import assert from "node:assert/strict";
const origin = "https://app.ayzo.io";
async function get(path, options = {}) {
  const start = performance.now();
  const r = await fetch(origin + path, { ...options, redirect: "error", signal: AbortSignal.timeout(15000) });
  console.log(path + " " + r.status + " " + Math.round(performance.now() - start) + "ms");
  return r;
}
const catalogResponse = await get("/api/public/plans");
assert.equal(catalogResponse.status, 200);
const catalog = await catalogResponse.json();
assert.equal(catalog.liveNetworkCount, 30);
assert.equal(new Set(catalog.liveNetworks.map(x => x.id)).size, 30);
assert.equal(catalog.guestAccess.analysisQuota.count, 1);
assert.equal(catalog.guestAccess.freeAccountUpgrade.count, 3);
assert.equal(catalog.guestAccess.freeAccountUpgrade.perNetworkCount, 2);
assert.equal(catalog.plans.pro.monthlyPriceUsd, 19);
assert.equal(catalog.plans.advanced.monthlyPriceUsd, 69);
assert.equal(catalogResponse.headers.get("access-control-allow-origin"), "*");
const cors = await get("/api/public/plans", { method: "OPTIONS", headers: { Origin: "https://ayzo.io", "Access-Control-Request-Method": "GET" } });
assert.equal(cors.status, 204);
assert.equal(cors.headers.get("access-control-allow-origin"), "*");
for (const path of ["/", "/privacy"]) assert.equal((await get(path)).status, 200);
console.log("PASS: public production catalog, quotas, prices, CORS and pages. No login, provider RPC, payment or analysis requests.");
