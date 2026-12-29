import assert from "node:assert/strict";

// Production is deliberately closed to the manual-key pilot. No credentials,
// real blockchain subjects, account changes or paid analysis are involved.
const endpoint = "https://app.ayzo.io/api/mcp/v2-pilot";
const version = "2026-07-28";
for (const [name, headers, body] of [
  ["anonymous discovery", { "Content-Type": "application/json", "MCP-Protocol-Version": version, "Mcp-Method": "server/discover" }, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "server/discover", params: { _meta: { "io.modelcontextprotocol/protocolVersion": version, "io.modelcontextprotocol/clientCapabilities": {} } } })],
  ["invalid bearer", { "Content-Type": "application/json", Authorization: "Bearer invalid-test-value" }, "{}"],
  ["browser origin", { "Content-Type": "application/json", Origin: "https://example.test" }, "{}"],
]) {
  const response = await fetch(endpoint, { method: "POST", headers, body, redirect: "error", signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 404, name + ": production pilot must remain disabled");
  assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
  assert.deepEqual(await response.json(), { error: "Not found" });
  console.log("PASS: " + name + " — production pilot disabled");
}
console.log(JSON.stringify({ productionPilotDisabled: true, anonymousPostChecks: 3, analysisCalls: 0, scope: "Production isolation only; not authenticated staging or OAuth acceptance." }));
