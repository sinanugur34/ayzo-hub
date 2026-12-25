import assert from "node:assert/strict";
import test from "node:test";
import { observeMintControls, TOKEN_2022_PROGRAM, LEGACY_TOKEN_PROGRAM } from "./mintControls";

const authority = "11111111111111111111111111111111";
test("parsed Token-2022 observations retain explicit nulls and exact reported fees", () => {
  const result = observeMintControls(TOKEN_2022_PROGRAM, { extensions: [
    { extension: "permanentDelegate", state: { delegate: authority } },
    { extension: "transferHook", state: { programId: authority, authority: null } },
    { extension: "defaultAccountState", state: { accountState: "frozen" } },
    { extension: "nonTransferable" },
    { extension: "transferFeeConfig", state: {
      transferFeeConfigAuthority: null, withdrawWithheldAuthority: authority,
      olderTransferFee: { epoch: 12, maximumFee: "9007199254740993", transferFeeBasisPoints: 100 },
      newerTransferFee: { epoch: 13, maximumFee: 20, transferFeeBasisPoints: 0 },
    } },
    { extension: "futureExtension", state: { secretField: "do-not-copy" } },
  ] }, 1234);
  assert.equal(result.program, "token-2022");
  assert.equal(result.coverage, "partial");
  assert.equal(result.rpcSlot, 1234);
  assert.equal(result.observations.length, 5);
  assert.deepEqual(result.unassessedExtensions, ["futureExtension"]);
  assert.ok(result.observations.flatMap(x => x.fields).some(f => f.value === "9007199254740993"));
  assert.ok(result.observations.flatMap(x => x.fields).some(f => f.value === "None reported"));
  assert.ok(!JSON.stringify(result).includes("do-not-copy"));
});
test("missing, malformed and unknown extensions never imply absence or revoked authority", () => {
  assert.equal(observeMintControls(TOKEN_2022_PROGRAM, {}, null).coverage, "unavailable");
  assert.equal(observeMintControls(LEGACY_TOKEN_PROGRAM, {}, 0).coverage, "not-applicable");
  assert.equal(observeMintControls("unknown", { extensions: [{ extension: "nonTransferable" }] }, 1).coverage, "unavailable");
  const result = observeMintControls(TOKEN_2022_PROGRAM, { extensions: [
    { extension: "permanentDelegate", state: {} },
    { extension: "permanentDelegate", state: { delegate: null } },
    { extension: "transferFeeConfig", state: { olderTransferFee: { maximumFee: Number.MAX_SAFE_INTEGER + 1, transferFeeBasisPoints: 10001 } } },
    { extension: "<script>" },
  ] }, -1);
  assert.equal(result.rpcSlot, null);
  assert.equal(result.observations[0].fields[0].value, "Unavailable");
  assert.ok(result.unassessedExtensions.includes("duplicate:permanentDelegate"));
  assert.ok(result.unassessedExtensions.includes("unparseable"));
  assert.ok(result.observations[1].fields.every(f => f.value === "Unavailable"));
  assert.equal(observeMintControls(TOKEN_2022_PROGRAM, { extensions: [] }, 0).coverage, "partial");
});
