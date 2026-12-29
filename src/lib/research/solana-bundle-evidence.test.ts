import assert from "node:assert/strict";
import test from "node:test";
import evidence from "./solana-bundle-evidence.json";

test("same-slot pair examples reproduce integer combinatorics without claiming measured accuracy", () => {
  assert.equal(evidence.kind, "synthetic-methodology-example");
  for (const row of evidence.examples) {
    assert.ok(Number.isSafeInteger(row.transactionCount) && row.transactionCount >= 2);
    assert.equal(row.sameSlotPairs, row.transactionCount * (row.transactionCount - 1) / 2);
  }
  assert.ok(evidence.scope.includes("not observed Solana slots"));
  assert.ok(evidence.scope.includes("false-positive rates"));
  assert.deepEqual(evidence.sourceReferences.map(source => new URL(source.url).hostname), ["docs.jito.wtf", "solana.com", "solana.com"]);
});
