import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { issueServerEvidenceReceipt, verifyServerEvidenceReceipt, receiptSubject } from "./serverEvidenceReceipt";
import { handleDataExportRequest } from "./dataExportRequest";
import { lockServerEvidence, lockerSnapshotHash, verifyLockerSnapshot } from "./evidenceLockerIntegrity";

const secret = "ab".repeat(32);
const lockerSecret = "cd".repeat(32);
const userId = "account-test";
const now = Date.parse("2026-12-25T09:00:00Z");
function fixtureAddress(version: number) {
  const hash = (x: Buffer) => createHash("sha256").update(x).digest();
  const payload = Buffer.concat([Buffer.from([version]), Buffer.alloc(20, 7)]);
  const bytes = Buffer.concat([payload, hash(hash(payload)).subarray(0, 4)]);
  let value = BigInt("0x" + bytes.toString("hex"));
  let encoded = "";
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  while (value > 0n) {
    encoded = alphabet[Number(value % 58n)] + encoded;
    value /= 58n;
  }
  for (const byte of bytes) {
    if (byte !== 0) break;
    encoded = "1" + encoded;
  }
  return encoded;
}
for (const [network, version] of [["bitcoin", 0], ["dogecoin", 30], ["litecoin", 48]] as const) {
  test(network + " preserves exact address and authenticates reports and locker", () => {
    const address = fixtureAddress(version);
    const input = { network, address, userId, secret, now,
      engineResult: { coverage: "partial", history: { transactions: [{transactionHash: "fixture-tx", blockHeight: 42}] }, modules: {}, findings: [] } };
    const receipt = issueServerEvidenceReceipt(input);
    assert.ok(receipt);
    const verified = verifyServerEvidenceReceipt({ ...input, receipt });
    assert.ok(verified);
    assert.equal(verified.address, address);
    assert.equal(verified.snapshot.metrics.transactionCount, 1);
    assert.equal(verified.snapshot.metrics.latestBlockHeight, 42);
    assert.equal(receiptSubject(network, address)?.subjectType, "wallet");
    assert.equal(verifyServerEvidenceReceipt({ ...input, address: fixtureAddress(version === 0 ? 30 : 0), receipt }), null);
    assert.equal(verifyServerEvidenceReceipt({ ...input, network: "ethereum", receipt }), null);
    if (address !== address.toLowerCase()) assert.equal(verifyServerEvidenceReceipt({ ...input, address: address.toLowerCase(), receipt }), null);
    const body = { network, subjectType: "wallet", subjectValue: address, title: "Test", format: "json", serverEvidenceReceipt: receipt };
    const result = handleDataExportRequest({ authenticated: true, planId: "pro", body, receiptContext: { userId, secret, now } });
    assert.equal(result.status, 200);
    if (result.status !== 200) throw Error("missing export");
    assert.equal(JSON.parse(result.body.export.content).report.subject.value, address);
    assert.equal(result.body.export.integrity.provenance, "server-engine-snapshot");
    const binding = { userId, itemId: "locker-1", savedAnalysisId: "saved-1" };
    const snapshot = lockServerEvidence({ receipt, binding, network, subjectValue: address, subjectType: "wallet", receiptSecret: secret, lockerSecret, now });
    assert.ok(snapshot);
    assert.equal(verifyLockerSnapshot(snapshot, lockerSnapshotHash(snapshot), binding, lockerSecret), "server-authenticated");
  });
}
test("unsupported networks and oversized address inputs are rejected", () => {
  for (const network of ["near", "solana", "unknown", "__proto__"]) assert.equal(receiptSubject(network, fixtureAddress(0)), null);
  assert.equal(receiptSubject("dogecoin", "D".repeat(10000)), null);
});
