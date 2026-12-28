import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../integrations/mcp-registry/server.json", import.meta.url), "utf8"));
async function json(url) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20000), headers: { Accept: "application/json" } });
  assert.equal(response.status, 200, new URL(url).hostname + " HTTP status");
  return response.json();
}
const card = await json("https://ayzo.io/mcp-server-card.json");
for (const field of ["name", "version", "title", "websiteUrl"]) assert.equal(manifest[field], card[field], field + " mismatch");
assert.deepEqual(manifest.remotes, card.remotes.map(({ type, url }) => ({ type, url })));
console.log("Registry manifest / live card identity and endpoint parity: PASS");

// Read-only registry lookup. Not finding a record is not a test failure;
// a failed request is unknown rather than evidence of absence.
let registry;
try {
  const url = new URL("https://registry.modelcontextprotocol.io/v0.1/servers");
  url.searchParams.set("search", manifest.name);
  const response = await json(url);
  assert.ok(Array.isArray(response.servers), "unexpected registry response");
  const records = response.servers.filter(item => item.server?.name === manifest.name);
  const exact = records.filter(item => item.server.version === manifest.version && item.server.remotes?.some(remote => remote.type === manifest.remotes[0].type && remote.url === manifest.remotes[0].url));
  registry = { status: exact.length ? "exact-record-found" : records.length ? "name-found-version-or-endpoint-differs" : response.metadata?.nextCursor ? "unknown-more-results" : "not-found-in-query", records: records.length };
} catch (error) {
  registry = { status: "unknown", reason: error instanceof Error ? error.message : "lookup failed" };
}
console.log(JSON.stringify({ manifest: manifest.name, version: manifest.version, registry }, null, 2));
