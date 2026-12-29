import assert from "node:assert/strict";

// Local owner-operated, metadata-only acceptance. Never put keys into command
// arguments, source code, CI logs, tool arguments or chat.
try {
const endpoint = new URL(process.env.AYZO_MCP_PILOT_URL ?? "https://invalid.example");
assert.equal(endpoint.protocol, "https:");
assert.match(endpoint.hostname, /^ayzo-[a-z0-9]+-ayzo1\.vercel\.app$/);
assert.equal(endpoint.pathname, "/api/mcp/v2-pilot");
assert.ok(!endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash && !endpoint.port);
assert.equal(process.env.AYZO_STAGING_ISOLATION_CONFIRMED, "1", "Verify preview database/Redis/provider isolation and owner authorization before setting this flag.");
const key = process.env.AYZO_API_KEY;
if (!/^ayzo_live_[A-Za-z0-9_-]{43}$/.test(key ?? "")) throw new Error("Invalid local API key configuration");
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const version = "2026-07-28";
const meta = { "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {}, "io.modelcontextprotocol/clientInfo": { name: "ayzo-owner-pilot-acceptance", version: "1.0.0" } };
let id = 0;
async function rpc(method, params = {}) {
  const requestId = ++id;
  const r = await fetch(endpoint, { method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", Accept: "application/json", "MCP-Protocol-Version": version, "Mcp-Method": method,
      ...(method === "tools/call" ? { "Mcp-Name": params.name } : {}),
      ...(bypass ? { "x-vercel-protection-bypass": bypass } : {}),
    }, body: JSON.stringify({ jsonrpc: "2.0", id: requestId, method, params: { ...params, _meta: meta } }) });
  if (r.status !== 200) throw new Error(method + " returned HTTP " + r.status);
  const raw = await r.text();
  if (raw.length > 128000 || raw.includes(key) || (bypass && raw.includes(bypass))) throw new Error("Unexpected or sensitive response withheld");
  const body = JSON.parse(raw);
  if (body.id !== requestId || body.jsonrpc !== "2.0" || !body.result || body.error || body.result.isError) throw new Error(method + " did not complete");
  console.log("PASS " + method + (params.name ? " " + params.name : ""));
  return body.result;
}
  const discovery = await rpc("server/discover");
  assert.ok(discovery.supportedVersions.includes(version));
  const listed = await rpc("tools/list");
  assert.deepEqual(listed.tools.map(t => t.name), ["describe_network_capabilities", "analyze_address"]);
  const coverage = await rpc("tools/call", { name: "describe_network_capabilities", arguments: { network: "solana" } });
  assert.equal(JSON.parse(coverage.content[0].text).network.id, "solana");
  console.log(JSON.stringify({ metadataChecks: 3, analysisCalls: 0, scope: "Authenticated preview metadata only; existing API key last-used telemetry may update. No analysis quota consumed by this client." }));
} catch {
  console.error("Preview metadata acceptance failed; inspect owner-side status without revealing credentials. No automatic retry.");
  process.exitCode = 1;
}
