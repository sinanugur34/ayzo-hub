import assert from "node:assert/strict";
import test from "node:test";
import { buildPublicApiContract, publicApiNetworks } from "./publicApiContract";
import { NETWORKS } from "../networks/registry";

test("OpenAPI describes the existing authenticated API and canonical live networks", () => {
  const spec = buildPublicApiContract();
  assert.equal(spec.openapi, "3.1.0");
  const post = spec.paths["/api/v1/intelligence"].post;
  assert.deepEqual(post.security, [{ ayzoBearer: [] }]);
  assert.equal(spec.components.securitySchemes.ayzoBearer.scheme, "bearer");
  assert.deepEqual(publicApiNetworks, Object.values(NETWORKS).filter(n => n.status === "live").map(n => n.id));
  assert.equal(new Set(publicApiNetworks).size, 30);
  assert.ok(!publicApiNetworks.some(network => String(network) === "near"));
  assert.ok(post.responses["429"]);
});
