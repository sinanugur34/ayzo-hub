import assert from "node:assert/strict";
import test from "node:test";
import { issueServerEvidenceReceipt, verifyServerEvidenceReceipt, EVIDENCE_RECEIPT_TTL_MS } from "./serverEvidenceReceipt";

const secret = "ab".repeat(32);
const now = Date.parse("2026-12-24T12:00:00Z");
const address = "0x" + "aB".repeat(20);
const input = {
  userId: "test-account-a",
  network: "ethereum",
  address,
  secret,
  now,
  engineResult: {
    coverage: "partial", assetKind: "wallet",
    moduleSummary: { total: 3, complete: 1, limited: 2 },
    modules: { walletRelationships: { status: "limited" } },
    findings: [{ id: "f1", title: "Bounded finding" }],
  },
};

test("receipt authenticates server snapshot, exact chain and normalized EVM subject", () => {
  const receipt = issueServerEvidenceReceipt(input);
  assert.ok(receipt);
  const verified = verifyServerEvidenceReceipt({ ...input, receipt, address: address.toLowerCase() });
  assert.ok(verified);
  assert.equal(verified.snapshot.capturedAt, new Date(now).toISOString());
  assert.equal(verified.snapshot.metrics.moduleTotal, 3);
  assert.equal(verified.snapshot.modules.walletRelationships, "limited");
  assert.equal(verified.snapshot.coverage, "partial");
  assert.equal(verified.expiresAt, now + EVIDENCE_RECEIPT_TTL_MS);
  assert.ok(!Buffer.from(receipt.payload, "base64url").toString().includes(input.userId));
});

test("rejects different account, network, subject, secret, expiry or future timestamp", () => {
  const receipt = issueServerEvidenceReceipt(input);
  assert.ok(receipt);
  for (const change of [
    { userId: "test-account-b" }, { network: "base" },
    { address: "0x" + "c".repeat(40) }, { secret: "cd".repeat(32) },
    { now: now + EVIDENCE_RECEIPT_TTL_MS }, { now: now - 1 },
  ]) {
    assert.equal(verifyServerEvidenceReceipt({ ...input, receipt, ...change }), null);
  }
});

test("modified payload and malformed MAC are rejected; never issue without a dedicated key", () => {
  const receipt = issueServerEvidenceReceipt(input);
  assert.ok(receipt);
  const decoded = JSON.parse(Buffer.from(receipt.payload, "base64url").toString());
  decoded.snapshot.metrics.moduleTotal = 999;
  const tampered = { ...receipt, payload: Buffer.from(JSON.stringify(decoded)).toString("base64url") };
  assert.equal(verifyServerEvidenceReceipt({ ...input, receipt: tampered }), null);
  for (const mac of ["", "00".repeat(32), "z".repeat(64)]) {
    assert.equal(verifyServerEvidenceReceipt({ ...input, receipt: { ...receipt, mac } }), null);
  }
  for (const change of [{ secret: undefined }, { secret: "short" }, { network: "near" }, { network: "__proto__" }, { address: "invalid" }]) {
    assert.equal(issueServerEvidenceReceipt({ ...input, ...change }), null);
  }
});
