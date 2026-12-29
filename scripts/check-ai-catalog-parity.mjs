import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../integrations/mcp-registry/server.json", import.meta.url), "utf8"));
async function get(url, type) {
  const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000), headers: { Accept: type } });
  assert.equal(r.status, 200, url + " HTTP status");
  assert.ok((r.headers.get("content-type") ?? "").includes(type), url + " media type");
  return type === "application/json" ? r.json() : r.text();
}
const plans = await get("https://app.ayzo.io/api/public/plans", "application/json");
const coverage = await get("https://app.ayzo.io/api/public/coverage", "application/json");
const ids = rows => rows.map(row => row.id).sort();
assert.equal(plans.liveNetworkCount, plans.liveNetworks.length);
assert.equal(coverage.liveNetworkCount, coverage.networks.length);
assert.equal(plans.liveNetworkCount, coverage.liveNetworkCount);
assert.deepEqual(ids(plans.liveNetworks), ids(coverage.networks));
for (const network of coverage.networks) {
  const source = plans.liveNetworks.find(row => row.id === network.id);
  assert.equal(source.name, network.name);
  assert.equal(source.family, network.family);
  assert.deepEqual([...new Set(source.capabilities)].sort(), [...network.capabilities].sort());
}
for (const capability of coverage.capabilities) {
  const expected = coverage.networks.filter(n => n.capabilities.includes(capability.id)).map(n => n.id).sort();
  assert.equal(capability.networkCount, expected.length);
  assert.deepEqual([...capability.networkIds].sort(), expected);
}
console.log("Public catalog and coverage dataset parity: PASS; networks=" + plans.liveNetworkCount);

const robots = await get("https://ayzo.io/robots.txt", "text/plain");
assert.match(robots, /Content-Signal:\s*search=yes,\s*ai-input=yes,\s*ai-train=no/i, "existing marketing content-signal changed");
const llms = await get("https://ayzo.io/llms.txt", "text/plain");
assert.match(llms, new RegExp("(?:Declared live networks: " + plans.liveNetworkCount + "\\b|\\b" + plans.liveNetworkCount + " supported networks\\b)"));
assert.ok(llms.includes("https://app.ayzo.io/api/public/plans"), "canonical catalog link missing");
console.log("Marketing llms network count and existing content-signal: PASS");

// The search index may lag; verify the actual first-party press page against the live catalog.
const press = await get("https://ayzo.io/press/", "text/html");
const pressText = press.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const counts = [...pressText.matchAll(/\b(\d+)\s+blockchain networks\b/gi)].map(m => Number(m[1]));
assert.ok(counts.length > 0, "Press page network count missing");
assert.ok(counts.every(count => count === plans.liveNetworkCount), "Press page network-count drift: " + counts.join(", "));
console.log("Live press page network count: PASS; networks=" + plans.liveNetworkCount);

const card = JSON.parse(await get("https://ayzo.io/mcp-server-card.json", "application/mcp-server-card+json"));
for (const key of ["name", "version", "title", "websiteUrl"]) assert.equal(card[key], manifest[key]);
assert.deepEqual(card.remotes.map(({type,url}) => ({type,url})), manifest.remotes);
const query = new URL("https://registry.modelcontextprotocol.io/v0.1/servers");
query.searchParams.set("search", manifest.name);
const registry = await get(query, "application/json");
assert.ok(registry.servers.some(({server}) => server?.name === manifest.name &&
  server.version === manifest.version &&
  server.remotes?.some(remote => remote.type === manifest.remotes[0].type && remote.url === manifest.remotes[0].url)),
  "Exact public Registry record not confirmed in query; investigate pagination, service access, or registry drift");
console.log("Live card and public Registry identity: PASS");
console.log("Scope: public HTTP metadata consistency only; no actual crawler identification, indexing, AI rankings or private analysis measured.");
