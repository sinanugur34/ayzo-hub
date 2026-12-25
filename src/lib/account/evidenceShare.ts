import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { isEvidenceLockerUuid } from "./evidenceLocker";
import { isRecord } from "./validation";
import { verifyLockerSnapshot } from "./evidenceLockerIntegrity";
import { parseHistoricalSnapshot } from "./historicalChanges";
import { receiptSubject } from "./serverEvidenceReceipt";

export const SHARE_TTL_SECONDS = 24 * 60 * 60;
const HEX = /^[a-f0-9]{64}$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
type ShareRecord = { version: 1; userId: string; itemId: string; tokenHash: string; snapshotHash: string; expiresAt: number };
type LockerRow = { id: string; source_saved_analysis_id: string; snapshot: unknown; snapshot_sha256: string };
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function parseShareCode(value: unknown) {
  if (typeof value !== "string" || value.length !== 80) return null;
  const [itemId, token, extra] = value.split(".");
  return !extra && isEvidenceLockerUuid(itemId) && TOKEN.test(token ?? "") && itemId === itemId.toLowerCase() ? { itemId, token } : null;
}

export function createShareCode(row: LockerRow, userId: string, lockerKey: string | undefined, now = Date.now()) {
  if (!Number.isSafeInteger(now) || now < 0 || !isEvidenceLockerUuid(userId) || !isEvidenceLockerUuid(row.id) ||
      row.id !== row.id.toLowerCase() || !publicShareProjection(row, userId, lockerKey)) return null;
  const token = randomBytes(32).toString("base64url");
  const record: ShareRecord = { version: 1, userId, itemId: row.id, tokenHash: hash(token),
    snapshotHash: row.snapshot_sha256, expiresAt: now + SHARE_TTL_SECONDS * 1000 };
  return { code: row.id + "." + token, record };
}

export function parseShareRecord(value: unknown): ShareRecord | null {
  if (!isRecord(value) || value.version !== 1 || !isEvidenceLockerUuid(value.userId) || !isEvidenceLockerUuid(value.itemId) ||
      typeof value.tokenHash !== "string" || !HEX.test(value.tokenHash) ||
      typeof value.snapshotHash !== "string" || !HEX.test(value.snapshotHash) ||
      typeof value.expiresAt !== "number" || !Number.isSafeInteger(value.expiresAt)) return null;
  return {version: 1, userId: value.userId, itemId: value.itemId, tokenHash: value.tokenHash,
    snapshotHash: value.snapshotHash, expiresAt: value.expiresAt};
}

export function authenticateShareCode(code: unknown, stored: unknown, now = Date.now()) {
  const parsed = parseShareCode(code);
  const record = parseShareRecord(stored);
  if (!parsed || !record || parsed.itemId !== record.itemId || !Number.isSafeInteger(now) || now < 0 ||
      now >= record.expiresAt || record.expiresAt > now + SHARE_TTL_SECONDS * 1000) return null;
  if (!timingSafeEqual(Buffer.from(record.tokenHash, "hex"), Buffer.from(hash(parsed.token), "hex"))) return null;
  return record;
}

/** Never return account IDs, saved IDs, notes, seal or raw receipt to a share recipient. */
export function publicShareProjection(row: LockerRow, userId: string, lockerKey: string | undefined) {
  if (verifyLockerSnapshot(row.snapshot, row.snapshot_sha256, {
    userId, itemId: row.id, savedAnalysisId: row.source_saved_analysis_id,
  }, lockerKey) !== "server-authenticated" || !isRecord(row.snapshot)) return null;
  const analysis = row.snapshot.analysis;
  if (!isRecord(analysis) || typeof analysis.network !== "string" || typeof analysis.subjectValue !== "string") return null;
  const subject = receiptSubject(analysis.network, analysis.subjectValue);
  const payload = parseHistoricalSnapshot(analysis.payload);
  if (!subject || subject.subjectType !== analysis.subjectType || !payload || payload.network !== analysis.network) return null;
  return { version: 1, provenance: "server-engine-snapshot", network: analysis.network, subjectType: subject.subjectType,
    subjectValue: subject.address, snapshot: payload, limitation: "AYZO authenticated its stored bounded snapshot at retrieval. This is not independent proof of blockchain truth, ownership or finality." };
}
