import { createHmac, timingSafeEqual } from "node:crypto";
import { buildHistoricalSnapshot, type HistoricalSnapshotV1 } from "./historicalSnapshot";
import { parseHistoricalSnapshot } from "./historicalChanges";
import { getNetwork } from "../networks/registry";

import { isBitcoinMainnetAddress } from "../intelligence/bitcoin/address";
import { isDogecoinMainnetAddress } from "../intelligence/dogecoin/address";
import { isLitecoinMainnetAddress } from "../intelligence/litecoin/address";

const VERSION = "ayzo-evm-evidence-v1";
const UTXO_VERSION = "ayzo-utxo-evidence-v1";
export const EVIDENCE_RECEIPT_TTL_MS = 24 * 60 * 60 * 1000;
export const MAX_EVIDENCE_PAYLOAD_BYTES = 64 * 1024;
const HEX = /^[a-f0-9]{64}$/;
const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

type EvidencePayload = {
  version: typeof VERSION | typeof UTXO_VERSION;
  network: string;
  address: string;
  issuedAt: number;
  expiresAt: number;
  snapshot: HistoricalSnapshotV1;
};

export type ServerEvidenceReceipt = {
  payload: string;
  mac: string;
};

export function receiptSubject(network: string, address: string): { address: string; subjectType: "entity" | "wallet"; version: typeof VERSION | typeof UTXO_VERSION } | null {
  if (!address || address.length > 128 || address !== address.trim()) return null;
  const definition = getNetwork(network);
  if (definition?.status !== "live") return null;
  if (definition.family === "evm" && EVM_ADDRESS.test(address)) return { address: address.toLowerCase(), subjectType: "entity", version: VERSION };
  const valid = network === "bitcoin" ? isBitcoinMainnetAddress(address)
    : network === "dogecoin" ? isDogecoinMainnetAddress(address)
    : network === "litecoin" ? isLitecoinMainnetAddress(address) : false;
  return valid ? { address, subjectType: "wallet", version: UTXO_VERSION } : null;
}

function key(secret: string | undefined): Buffer | null {
  return secret && HEX.test(secret) ? Buffer.from(secret, "hex") : null;
}

function macFor(secret: Buffer, userId: string, payload: string, version: EvidencePayload["version"]): string {
  // The authenticated account is bound into the MAC, not exposed in the receipt.
  return createHmac("sha256", secret)
    .update(JSON.stringify([version, userId, payload]))
    .digest("hex");
}

/** Only call on output from the actual server-side analysis engine, never on a client snapshot. */
export function issueServerEvidenceReceipt(input: {
  userId: string;
  network: string;
  address: string;
  engineResult: unknown;
  secret: string | undefined;
  now?: number;
}): ServerEvidenceReceipt | null {
  const secret = key(input.secret);
  const now = input.now ?? Date.now();
  const subject = receiptSubject(input.network, input.address);
  if (!secret || !input.userId || !subject || !Number.isSafeInteger(now) ||
      now < 0 || now > 8.64e15 - EVIDENCE_RECEIPT_TTL_MS) return null;

  const snapshot = buildHistoricalSnapshot(input.network, input.engineResult);
  if (!snapshot) return null;
  const payload: EvidencePayload = {
    version: subject.version,
    network: input.network,
    address: subject.address,
    issuedAt: now,
    expiresAt: now + EVIDENCE_RECEIPT_TTL_MS,
    snapshot: { ...snapshot, capturedAt: new Date(now).toISOString() },
  };
  const bytes = Buffer.from(JSON.stringify(payload), "utf8");
  if (bytes.length > MAX_EVIDENCE_PAYLOAD_BYTES) return null;
  const encoded = bytes.toString("base64url");
  return { payload: encoded, mac: macFor(secret, input.userId, encoded, subject.version) };
}

export function verifyServerEvidenceReceipt(input: {
  receipt: unknown;
  userId: string;
  network: string;
  address: string;
  secret: string | undefined;
  now?: number;
}): EvidencePayload | null {
  const secret = key(input.secret);
  const now = input.now ?? Date.now();
  const subject = receiptSubject(input.network, input.address);
  if (!secret || !input.userId || !subject || !Number.isSafeInteger(now) || now < 0 ||
      !input.receipt || typeof input.receipt !== "object") return null;
  const receipt = input.receipt as Record<string, unknown>;
  if (typeof receipt.payload !== "string" ||
      receipt.payload.length > Math.ceil(MAX_EVIDENCE_PAYLOAD_BYTES * 4 / 3) ||
      !/^[A-Za-z0-9_-]+$/.test(receipt.payload) ||
      typeof receipt.mac !== "string" || !HEX.test(receipt.mac)) return null;
  const expected = macFor(secret, input.userId, receipt.payload, subject.version);
  if (!timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(receipt.mac, "hex"))) return null;

  try {
    const bytes = Buffer.from(receipt.payload, "base64url");
    if (bytes.length > MAX_EVIDENCE_PAYLOAD_BYTES || bytes.toString("base64url") !== receipt.payload) return null;
    const data = JSON.parse(bytes.toString("utf8")) as EvidencePayload;
    if (data.version !== subject.version || data.network !== input.network ||
        data.address !== subject.address ||
        !Number.isSafeInteger(data.issuedAt) || !Number.isSafeInteger(data.expiresAt) ||
        data.issuedAt < 0 || data.issuedAt > now || data.expiresAt <= now ||
        data.expiresAt - data.issuedAt !== EVIDENCE_RECEIPT_TTL_MS) return null;
    const snapshot = parseHistoricalSnapshot(data.snapshot);
    if (!snapshot || snapshot.network !== data.network ||
        snapshot.capturedAt !== new Date(data.issuedAt).toISOString()) return null;
    return { ...data, snapshot };
  } catch {
    return null;
  }
}
