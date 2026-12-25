import assert from "node:assert/strict";
import test from "node:test";
import { createLocalMcpAdapter } from "./localMcpAdapter";
import { generateApiKey } from "./apiKeys";

const request = (method: string, params: unknown = {}) => ({ jsonrpc: "2.0", id: 1, method, params });
async function initialize(adapter: ReturnType<typeof createLocalMcpAdapter>) {
  const response = await adapter(request("initialize", { protocolVersion: "2025-11-25" }));
  assert.ok(response && "result" in response);
  assert.equal(await adapter({ jsonrpc: "2.0", method: "notifications/initialized" }), undefined);
}

test("local MCP catalog is quota-free; analysis requires confirmation and uses only the fixed API", async () => {
  const key = generateApiKey().token;
  let calls = 0;
  const fetcher: typeof fetch = async (url, init) => {
    calls++;
    assert.equal(url, "https://app.ayzo.io/api/v1/intelligence");
    assert.equal(init?.redirect, "error");
    assert.equal(new Headers(init?.headers).get("authorization"), "Bearer " + key);
    assert.deepEqual(JSON.parse(String(init?.body)), { network: "ethereum", address: "0x" + "1".repeat(40) });
    return Response.json({ ok: true, coverage: "partial" });
  };
  const adapter = createLocalMcpAdapter({ apiKey: key, fetcher });
  await initialize(adapter);
  const list = await adapter(request("tools/list"));
  assert.match(JSON.stringify(list), /analyze_address/);
  await adapter(request("tools/call", { name: "list_networks" }));
  const args = { network: "ethereum", address: "0x" + "1".repeat(40) };
  const rejected = await adapter(request("tools/call", { name: "analyze_address", arguments: args }));
  assert.match(JSON.stringify(rejected), /confirmation/);
  assert.equal(calls, 0);
  const response = await adapter(request("tools/call", { name: "analyze_address", arguments: { ...args, confirmQuotaUse: true } }));
  assert.match(JSON.stringify(response), /partial/);
  assert.ok(!JSON.stringify(response).includes(key));
  assert.equal(calls, 1);
});

test("failed API call is not retried and key is not echoed", async () => {
  let calls = 0;
  const key = generateApiKey().token;
  const adapter = createLocalMcpAdapter({ apiKey: key, fetcher: async () => { calls++; return Response.json({ error: key }, { status: 429 }); } });
  await initialize(adapter);
  const response = await adapter(request("tools/call", { name: "analyze_address", arguments: { network: "bitcoin", address: "test", confirmQuotaUse: true } }));
  assert.equal(calls, 1);
  assert.match(JSON.stringify(response), /429/);
  assert.ok(!JSON.stringify(response).includes(key));
});
