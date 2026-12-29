import assert from "node:assert/strict";
import test from "node:test";
import evidence from "./role-and-bridge-evidence.json";

test("synthetic role history distinguishes creation, available observations and missing records", () => {
  assert.equal(evidence.kind, "synthetic-methodology-example");
  const d = evidence.developer;
  assert.notEqual(d.creation.transactionSender, d.creation.createdBy);
  assert.notEqual(d.observations[0].admin, d.observations[1].admin);
  assert.notEqual(d.observations[0].implementation, d.observations[1].implementation);
  assert.equal(d.observations[2].admin, null);
  assert.equal(d.observations[2].implementation, null);
  assert.ok(evidence.scope.includes("not real deployments"));
});
test("synthetic message correlation requires all four illustrative fields", () => {
  const { source, candidates } = evidence.bridge;
  const matches = candidates.filter(c => c.chain === source.chain && c.emitter === source.emitter && c.sequence === source.sequence && c.destinationChain === source.destinationChain);
  assert.deepEqual(matches.map(c => c.label), ["Exact illustrative identifier"]);
  assert.ok(evidence.scope.includes("bridge transactions"));
});
