import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { isRecord } from "./validation";
import { receiptSubject, verifyServerEvidenceReceipt } from "./serverEvidenceReceipt";

const HEX = /^[a-f0-9]{64}$/;
const SEAL_VERSION = "ayzo-locker-seal-v1";

export type LockerBinding = { userId: string; itemId: string; savedAnalysisId: string };
export type LockerVerification = "server-authenticated" | "legacy-unverified" | "integrity-mismatch" | "verification-unavailable" | "invalid-seal";

// Keep the original Locker canonicalization for legacy hashes.
export function stableLockerStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(stableLockerStringify).join(",") + "]";
  const record = value as Record<string, unknown>;
  return "{" + Object.keys(record).sort().map(k =>
    JSON.stringify(k) + ":" + stableLockerStringify(record[k])
  ).join(",") + "}";
}

export function lockerSnapshotHash(snapshot: unknown): string {
  return createHash("sha256").update(stableLockerStringify(snapshot)).digest("hex");
}

function sealKey(secret: string | undefined): Buffer | null {
  return secret && HEX.test(secret) ? Buffer.from(secret, "hex") : null;
}

function sealFor(snapshot: unknown, binding: LockerBinding, key: Buffer): string {
  return createHmac("sha256", key).update(stableLockerStringify([
    SEAL_VERSION, binding.userId, binding.itemId, binding.savedAnalysisId, snapshot,
  ])).digest("hex");
}

export function lockServerEvidence(input: {
  receipt: unknown;
  binding: LockerBinding;
  network: string;
  subjectType: string;
  subjectValue: string;
  receiptSecret: string | undefined;
  lockerSecret: string | undefined;
  now?: number;
}) {
  const key = sealKey(input.lockerSecret);
  if (!key || !input.receiptSecret || !HEX.test(input.receiptSecret) ||
      input.lockerSecret === input.receiptSecret || receiptSubject(input.network, input.subjectValue)?.subjectType !== input.subjectType) return null;
  const now = input.now ?? Date.now();
  const verified = verifyServerEvidenceReceipt({
    userId: input.binding.userId, network: input.network, address: input.subjectValue,
    receipt: input.receipt, secret: input.receiptSecret, now,
  });
  if (!verified) return null;
  // Only the authenticated engine snapshot, not mutable saved-analysis metadata.
  const snapshot = {
    version: 1,
    sourceSavedAnalysisId: input.binding.savedAnalysisId,
    capturedAt: new Date(now).toISOString(),
    serverProvenance: {
      type: "server-engine-snapshot",
      receiptIssuedAt: new Date(verified.issuedAt).toISOString(),
      sealVersion: SEAL_VERSION,
    },
    analysis: {
      network: verified.network, subjectType: receiptSubject(verified.network, verified.address)!.subjectType, subjectValue: verified.address,
      title: "AYZO " + verified.network + " Address Analysis",
      payload: verified.snapshot,
    },
  };
  return { ...snapshot, serverSeal: sealFor(snapshot, input.binding, key) };
}

export function verifyLockerSnapshot(
  snapshot: unknown, storedHash: unknown, binding: LockerBinding, lockerSecret: string | undefined
): LockerVerification {
  try {
    if (!isRecord(snapshot) || typeof storedHash !== "string" || !HEX.test(storedHash) ||
        lockerSnapshotHash(snapshot) !== storedHash) return "integrity-mismatch";
    // Existing direct database inserts can supply arbitrary JSON and hashes.
    // A label alone must never be accepted as authenticated provenance.
    if (!Object.prototype.hasOwnProperty.call(snapshot, "serverSeal") &&
        !Object.prototype.hasOwnProperty.call(snapshot, "serverProvenance")) return "legacy-unverified";
    const { serverSeal, ...unsigned } = snapshot;
    if (typeof serverSeal !== "string" || !HEX.test(serverSeal) ||
        !isRecord(unsigned.serverProvenance) ||
        unsigned.serverProvenance.type !== "server-engine-snapshot" ||
        unsigned.serverProvenance.sealVersion !== SEAL_VERSION ||
        unsigned.sourceSavedAnalysisId !== binding.savedAnalysisId) return "invalid-seal";
    const key = sealKey(lockerSecret);
    if (!key) return "verification-unavailable";
    const expected = sealFor(unsigned, binding, key);
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(serverSeal, "hex"))
      ? "server-authenticated" : "invalid-seal";
  } catch {
    return "integrity-mismatch";
  }
}
