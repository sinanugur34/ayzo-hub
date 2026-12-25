import assert from "node:assert/strict";

const BASE = "http://127.0.0.1:3180";
const get = path => fetch(BASE + path, { redirect:"error", signal:AbortSignal.timeout(5000) });
const post = (path, body) => fetch(BASE + path, { method:"POST", redirect:"error", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body), signal:AbortSignal.timeout(5000) });
let response;
for(let i=0;i<30;i++){
  try { response=await get("/api/public/plans"); if(response.ok) break; } catch {}
  await new Promise(resolve=>setTimeout(resolve,1000));
}
assert.ok(response?.ok,"Local production server is unavailable");
const catalog=await response.json();
assert.equal(catalog.liveNetworkCount,30);
assert.equal(new Set(catalog.liveNetworks.map(n=>n.id)).size,30);
assert.equal(catalog.guestAccess.analysisQuota.count,1);
assert.equal(catalog.guestAccess.freeAccountUpgrade.count,3);
assert.equal(catalog.guestAccess.freeAccountUpgrade.perNetworkCount,2);
assert.equal(catalog.plans.pro.monthlyPriceUsd,19);
assert.equal(catalog.plans.advanced.monthlyPriceUsd,69);
const specResponse=await get("/api/public/openapi");
assert.equal(specResponse.status,200);
const spec=await specResponse.json();
assert.deepEqual(new Set(spec.paths["/api/v1/intelligence"].post.requestBody.content["application/json"].schema.properties.network.enum),new Set(catalog.liveNetworks.map(n=>n.id)));
const key=await get("/api/public/evidence-key");
assert.equal(key.status,503,"No private key configured: must fail closed");
assert.ok(key.headers.get("cache-control")?.includes("no-store"));
const share=await post("/api/public/evidence-share",{code:"invalid"});
assert.equal(share.status,404);
assert.ok(share.headers.get("cache-control")?.includes("no-store"));
assert.equal(share.headers.get("x-robots-tag"),"noindex, nofollow");
const privacy=await get("/privacy");
assert.equal(privacy.status,200);
assert.ok((await privacy.text()).includes("Optional sharing and integrations"));
console.log("PASS: actual built HTTP catalog, OpenAPI parity, disabled public evidence key/share and privacy content. No paid requests.");
