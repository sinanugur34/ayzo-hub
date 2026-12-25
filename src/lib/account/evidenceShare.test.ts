import assert from "node:assert/strict";
import { test } from "node:test";
import { issueServerEvidenceReceipt } from "./serverEvidenceReceipt";
import { lockServerEvidence, lockerSnapshotHash } from "./evidenceLockerIntegrity";
import { authenticateShareCode, createShareCode, publicShareProjection, SHARE_TTL_SECONDS } from "./evidenceShare";
test("share requires sealed owner-bound evidence, expires and does not expose private identifiers", () => {
  const userId = "12345678-1234-4234-8234-123456789abc";
  const itemId = "22345678-1234-4234-8234-123456789abc";
  const savedAnalysisId = "32345678-1234-4234-8234-123456789abc";
  const address = "0x" + "ab".repeat(20), now = 1_800_000_000_000;
  const receiptSecret = "12".repeat(32), lockerSecret = "34".repeat(32);
  const receipt = issueServerEvidenceReceipt({userId, network: "ethereum", address, secret: receiptSecret, now,
    engineResult: {ok:true, coverage:"partial", modules:{}, findings:[]}});
  assert.ok(receipt);
  const snapshot = lockServerEvidence({receipt, binding:{userId,itemId,savedAnalysisId}, network:"ethereum",
    subjectType:"entity", subjectValue:address, receiptSecret, lockerSecret, now});
  assert.ok(snapshot);
  const row = {id:itemId, source_saved_analysis_id:savedAnalysisId, snapshot, snapshot_sha256:lockerSnapshotHash(snapshot)};
  const share = createShareCode(row,userId,lockerSecret,now);
  assert.ok(share);
  assert.equal(JSON.stringify(share.record).includes(share.code.split(".")[1]),false);
  assert.ok(authenticateShareCode(share.code,share.record,now));
  assert.equal(authenticateShareCode(share.code,share.record,now + SHARE_TTL_SECONDS * 1000),null);
  assert.equal(authenticateShareCode(share.code,undefined,now),null);
  const replacement = createShareCode(row,userId,lockerSecret,now);
  assert.ok(replacement);
  assert.equal(authenticateShareCode(share.code,replacement.record,now),null);
  assert.equal(createShareCode(row,userId,undefined,now),null);
  const projection = publicShareProjection(row,userId,lockerSecret);
  assert.ok(projection);
  for (const value of [userId,itemId,savedAnalysisId,snapshot.serverSeal,receipt.payload]) {
    assert.equal(JSON.stringify(projection).includes(value),false);
  }
  assert.equal(publicShareProjection({...row,snapshot_sha256:"00".repeat(32)},userId,lockerSecret),null);
});