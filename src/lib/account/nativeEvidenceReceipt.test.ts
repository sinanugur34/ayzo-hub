import assert from "node:assert/strict";
import { test } from "node:test";
import { issueServerEvidenceReceipt, receiptSubject, verifyServerEvidenceReceipt } from "./serverEvidenceReceipt";
const secret = "12".repeat(32);
const now = 1_800_000_000_000;
test("native receipts use chain-specific subjects and account binding", () => {
  const fixtures = [
    ["sui", "0x1"], ["aptos", "0x1"], ["hedera", "0.0.42"],
    ["solana", "11111111111111111111111111111111"],
    ["hyperliquid", "0x" + "ab".repeat(20)], ["ton", "0:" + "ab".repeat(32)],
  ];
  for (const [network, address] of fixtures) {
    const subject = receiptSubject(network, address);
    assert.ok(subject, network);
    const receipt = issueServerEvidenceReceipt({ userId: "owner", network, address, secret, now,
      engineResult: { ok: true, coverage: "partial", modules: {}, findings: [], transactions: [] } });
    assert.ok(receipt, network);
    assert.ok(verifyServerEvidenceReceipt({ receipt, userId: "owner", network, address: subject.address, secret, now }));
    assert.equal(verifyServerEvidenceReceipt({ receipt, userId: "other", network, address, secret, now }), null);
  }
  assert.equal(receiptSubject("near", "example.near"), null);
  assert.equal(receiptSubject("solana", "invalid"), null);
});