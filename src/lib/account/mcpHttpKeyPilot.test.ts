import assert from "node:assert/strict";
import test from "node:test";
import { createMcpHttpKeyPilot, isMcpKeyPilotEnabled, MCP_PILOT_PROTOCOL } from "./mcpHttpKeyPilot";
import { generateApiKey } from "./apiKeys";

const key = generateApiKey().token;
const meta = { "io.modelcontextprotocol/protocolVersion": MCP_PILOT_PROTOCOL, "io.modelcontextprotocol/clientCapabilities": {} };
const args = { network: "ethereum", address: "0x" + "1".repeat(40), confirmQuotaUse: true };
function request(method: string, params: Record<string, unknown> = {}, extra: HeadersInit = {}, authorization = "Bearer " + key) {
  const headers = new Headers({ "Content-Type": "application/json", Accept: "application/json, text/event-stream", "MCP-Protocol-Version": MCP_PILOT_PROTOCOL, "Mcp-Method": method, Authorization: authorization });
  if (method === "tools/call") headers.set("Mcp-Name", String(params.name));
  new Headers(extra).forEach((v,k) => headers.set(k,v));
  return new Request("https://preview.example.test/api/mcp/v2-pilot", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta: meta } }) });
}
const call = (input: unknown, extra: HeadersInit = {}, authorization?: string) => request("tools/call", { name: "analyze_address", arguments: input }, extra, authorization);
const fail = async () => { throw Error("unexpected downstream"); };

test("manual-key pilot is impossible to enable in production", async () => {
  for (const env of [{}, { VERCEL_ENV: "production", AYZO_MCP_V2_KEY_PILOT_ENABLED: "1" }, { VERCEL_ENV: "preview" }, { VERCEL_ENV: "development", AYZO_MCP_V2_KEY_PILOT_ENABLED: "1" }]) assert.equal(isMcpKeyPilotEnabled(env), false);
  assert.equal(isMcpKeyPilotEnabled({ VERCEL_ENV: "preview", AYZO_MCP_V2_KEY_PILOT_ENABLED: "1" }), true);
  const handle = createMcpHttpKeyPilot({ enabled: false, analyze: fail, authorizeMetadata: fail });
  const r = await handle(call(args)); assert.equal(r.status, 404); assert.match(r.headers.get("cache-control") ?? "", /no-store/);
});
test("metadata uses verified account authorization, private caching and no analysis", async () => {
  let auths = 0;
  const handle = createMcpHttpKeyPilot({ enabled: true, analyze: fail, authorizeMetadata: async r => { auths++; assert.equal(r.headers.get("authorization"), "Bearer " + key); return 200; } });
  const discover = await (await handle(request("server/discover"))).json();
  assert.deepEqual(discover.result.supportedVersions, [MCP_PILOT_PROTOCOL]);
  assert.equal(discover.result.cacheScope, "private");
  const list = await (await handle(request("tools/list"))).json();
  assert.deepEqual(list.result.tools.map((t: { name: string }) => t.name), ["describe_network_capabilities","analyze_address"]);
  const coverage = await (await handle(request("tools/call", { name: "describe_network_capabilities", arguments: { network: "solana" } }))).json();
  assert.match(JSON.stringify(coverage), /walletRelationships/);
  assert.equal(auths, 3);
  const denied = createMcpHttpKeyPilot({ enabled: true, analyze: fail, authorizeMetadata: async () => 401 });
  assert.equal((await denied(request("tools/list"))).status, 401);
});
test("bad authorization, browser origins, protocol mismatches and missing consent never execute", async () => {
  const handle = createMcpHttpKeyPilot({ enabled: true, analyze: fail, authorizeMetadata: fail });
  assert.equal((await handle(call(args, {}, ""))).status, 401);
  assert.equal((await handle(call(args, { Origin: "https://evil.example.test" }))).status, 403);
  assert.equal((await handle(call(args, { "Mcp-Name": "other_tool" }))).status, 400);
  assert.equal((await handle(call(args, { "MCP-Protocol-Version": "2025-11-25" }))).status, 400);
  for (const bad of [{ ...args, confirmQuotaUse: false }, { ...args, apiKey: key }, { ...args, userId: "other" }, { ...args, network: "__proto__" }]) {
    const r = await (await handle(call(bad))).json(); assert.equal(r.result.isError, true);
  }
});
test("one confirmed call delegates exactly once to the existing API and never forwards cookies", async () => {
  let calls = 0;
  const handle = createMcpHttpKeyPilot({ enabled: true, authorizeMetadata: fail, analyze: async downstream => {
    calls++;
    assert.equal(downstream.url, "https://preview.example.test/api/v1/intelligence");
    assert.equal(downstream.headers.get("authorization"), "Bearer " + key);
    assert.equal(downstream.headers.get("cookie"), null);
    assert.equal(downstream.headers.get("x-forwarded-for"), "192.0.2.1");
    assert.deepEqual(await downstream.json(), { network: args.network, address: args.address });
    return Response.json({ coverage: "partial", api: { quota: { remaining: 1 } } });
  } });
  const r = await (await handle(call(args, { Cookie: "private=session", "X-Forwarded-For": "192.0.2.1" }))).json();
  assert.equal(r.result.isError, false); assert.match(JSON.stringify(r), /partial/); assert.equal(calls, 1);
  assert.ok(!JSON.stringify(r).includes(key));
});
test("authorization failures, upstream errors, oversized responses and credential echoes are fail-closed without retry", async () => {
  for (const mode of ["unauthorized","forbidden","quota","echo","large","throw"]) {
    let calls = 0;
    const handle = createMcpHttpKeyPilot({ enabled: true, authorizeMetadata: fail, analyze: async () => {
      calls++;
      if (mode === "throw") throw Error(key);
      if (mode === "echo") return Response.json({ data: key });
      if (mode === "large") return Response.json({ data: "x".repeat(2 * 1024 * 1024) });
      return Response.json({ error: key }, { status: mode === "unauthorized" ? 401 : mode === "forbidden" ? 403 : 429 });
    } });
    const r = await handle(call(args)); const body = await r.text();
    if (mode === "unauthorized" || mode === "forbidden") assert.equal(r.status, mode === "unauthorized" ? 401 : 403);
    else assert.equal(JSON.parse(body).result.isError, true);
    assert.equal(calls, 1); assert.ok(!body.includes(key));
  }
});
