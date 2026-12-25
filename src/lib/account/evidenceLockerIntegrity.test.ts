import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { issueServerEvidenceReceipt, EVIDENCE_RECEIPT_TTL_MS } from "./serverEvidenceReceipt";
import { lockServerEvidence, verifyLockerSnapshot, lockerSnapshotHash, stableLockerStringify } from "./evidenceLockerIntegrity";

const now = Date.parse("2026-12-25T05:00:00Z");
const receiptSecret = "ab".repeat(32);
const lockerSecret = "cd".repeat(32);
const binding = { userId: "account-a", itemId: "item-a", savedAnalysisId: "saved-a" };
const network = "ethereum";
const subjectValue = "0x" + "aB".repeat(20);
const receipt = issueServerEvidenceReceipt({
  userId: binding.userId, network, address: subjectValue, secret: receiptSecret, now,
  engineResult: { coverage: "partial", assetKind: "wallet", moduleSummary: { total: 3 }, modules: {}, findings: [] },
});
assert.ok(receipt);
const input = { binding, network, subjectType: "entity", subjectValue, receiptSecret, lockerSecret, receipt, now };
const sealed = lockServerEvidence(input);
assert.ok(sealed);

test("server seal persists independently of short-lived receipt and contains no receipt or account secret", () => {
  assert.equal(sealed.analysis.subjectValue, subjectValue.toLowerCase());
  assert.equal(sealed.analysis.payload.coverage, "partial");
  assert.equal(sealed.analysis.payload.metrics.moduleTotal, 3);
  assert.equal(sealed.serverProvenance.receiptIssuedAt, new Date(now).toISOString());
  const serialized = JSON.stringify(sealed);
  for (const sensitive of [receipt.payload, receipt.mac, receiptSecret, lockerSecret, binding.userId]) assert.ok(!serialized.includes(sensitive));
  assert.equal(verifyLockerSnapshot(sealed, lockerSnapshotHash(sealed), binding, lockerSecret), "server-authenticated");
  assert.equal(lockServerEvidence({ ...input, now: now + EVIDENCE_RECEIPT_TTL_MS }), null);
});

test("recomputed hash does not authenticate altered data or copied seals", () => {
  const modified = { ...sealed, analysis: { ...sealed.analysis, title: "forged title" } };
  assert.equal(verifyLockerSnapshot(modified, lockerSnapshotHash(sealed), binding, lockerSecret), "integrity-mismatch");
  assert.equal(verifyLockerSnapshot(modified, lockerSnapshotHash(modified), binding, lockerSecret), "invalid-seal");
  for (const wrong of [{ userId: "account-b" }, { itemId: "item-b" }, { savedAnalysisId: "saved-b" }]) {
    assert.notEqual(verifyLockerSnapshot(sealed, lockerSnapshotHash(sealed), { ...binding, ...wrong }, lockerSecret), "server-authenticated");
  }
  assert.equal(verifyLockerSnapshot(sealed, lockerSnapshotHash(sealed), binding, undefined), "verification-unavailable");
  assert.equal(verifyLockerSnapshot(sealed, lockerSnapshotHash(sealed), binding, "ef".repeat(32)), "invalid-seal");
});

test("legacy records keep existing canonical hash but never receive trusted provenance", () => {
  const legacy = { version: 1, analysis: { z: 2, a: "one" } };
  const canonical = '{"analysis":{"a":"one","z":2},"version":1}';
  assert.equal(stableLockerStringify(legacy), canonical);
  assert.equal(lockerSnapshotHash(legacy), createHash("sha256").update(canonical).digest("hex"));
  assert.equal(verifyLockerSnapshot(legacy, lockerSnapshotHash(legacy), binding, lockerSecret), "legacy-unverified");
  const fake = { ...legacy, serverProvenance: sealed.serverProvenance, serverSeal: "00".repeat(32), sourceSavedAnalysisId: binding.savedAnalysisId };
  assert.equal(verifyLockerSnapshot(fake, lockerSnapshotHash(fake), binding, lockerSecret), "invalid-seal");
});

test("lock requires matching subject, account and distinct configured keys", () => {
  for (const change of [
    { network: "base" }, { subjectType: "wallet" }, { subjectValue: "0x" + "c".repeat(40) },
    { binding: { ...binding, userId: "account-b" } }, { receipt: null }, { lockerSecret: undefined },
    { lockerSecret: receiptSecret }, { receiptSecret: undefined },
  ]) assert.equal(lockServerEvidence({ ...input, ...change }), null);
});
