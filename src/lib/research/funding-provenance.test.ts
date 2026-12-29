import assert from "node:assert/strict";
import test from "node:test";
import evidence from "./funding-provenance.json";

test("funding example distinguishes direct edges from reachable multi-hop paths", () => {
  assert.equal(evidence.kind, "synthetic-methodology-example");
  assert.equal(new Set(evidence.edges.map(edge => edge.id)).size, evidence.edges.length);
  assert.ok(evidence.edges.every(edge => Number.isSafeInteger(edge.amount) && edge.amount > 0));
  const incoming = (account: string) => evidence.edges.filter(edge => edge.to === account);
  assert.equal(incoming("A").reduce((sum, edge) => sum + edge.amount, 0), 100);
  assert.deepEqual(incoming("B").map(edge => edge.from), ["F"]);
  assert.deepEqual(incoming("C").map(edge => edge.from), ["A"]);
  const common = incoming("A").map(edge => edge.from).filter(source => incoming("B").some(edge => edge.from === source));
  assert.deepEqual(common, ["F"]);
  assert.deepEqual(incoming("C").flatMap(edge => incoming(edge.from).map(parent => [parent.from, edge.from, edge.to])), [["F", "A", "C"], ["G", "A", "C"]]);
  assert.ok(evidence.scope.includes("not blockchain observations"));
});
