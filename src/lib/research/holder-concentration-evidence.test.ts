import assert from "node:assert/strict";
import test from "node:test";
import evidence from "./holder-concentration-evidence.json";

test("holder example uses raw supply and preserves account versus subset denominators", () => {
  assert.equal(evidence.kind, "synthetic-methodology-example");
  const supply = BigInt(evidence.rawSupply);
  const balances = evidence.observedAccounts.map(account => BigInt(account.rawBalance));
  const observed = balances.reduce((sum, balance) => sum + balance, 0n);
  assert.ok(supply > 0n && balances.every(balance => balance >= 0n));
  assert.equal(new Set(evidence.observedAccounts.map(account => account.label)).size, balances.length);
  assert.equal(supply, 1_000_000n * 10n ** BigInt(evidence.decimals));
  assert.equal(observed * 100n / supply, 50n);
  assert.equal(observed * 100n / observed, 100n);
  assert.deepEqual(balances.map(balance => balance * 100n / supply), [25n, 15n, 10n]);
  assert.deepEqual(balances.map(balance => balance * 100n / observed), [50n, 30n, 20n]);
  assert.ok(evidence.scope.includes("Not an observed token"));
  assert.deepEqual(evidence.sourceReferences.map(source => new URL(source.url).hostname), ["solana.com", "solana.com", "eips.ethereum.org"]);
});
