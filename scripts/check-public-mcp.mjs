import assert from "node:assert/strict";

// Fixed public endpoint; only two known metadata tools are invoked.
// No analysis subjects, authentication, private data or paid calls.
const endpoint = "https://ayzo.io/api/mcp";
const version = "2026-07-28";
const meta = {
  "io.modelcontextprotocol/protocolVersion": version,
  "io.modelcontextprotocol/clientCapabilities": {},
  "io.modelcontextprotocol/clientInfo": { name: "ayzo-public-contract-smoke", version: "1.0.0" },
};
let id = 0;
async function rpc(method, params = {}) {
  const requestId = ++id;
  const response = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": version,
      "Mcp-Method": method,
      ...(method === "tools/call" ? { "Mcp-Name": params.name } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: requestId, method, params: { ...params, _meta: meta } }),
  });
  assert.equal(response.status, 200, method + " HTTP status");
  const type = response.headers.get("content-type") ?? "";
  const body = await response.text();
  let message;
  if (type.includes("application/json")) {
    message = JSON.parse(body);
  } else if (type.includes("text/event-stream")) {
    message = body.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n"))
      .filter(Boolean).map(data => JSON.parse(data)).find(item => item.id === requestId);
  } else {
    throw new Error(method + " unexpected media type");
  }
  assert.equal(message?.jsonrpc, "2.0");
  assert.equal(message.id, requestId);
  assert.ok(!message.error, method + " RPC error: " + (message.error?.code ?? ""));
  assert.ok(message.result, method + " missing result");
  console.log(method + (params.name ? " " + params.name : "") + ": PASS");
  return message.result;
}
const discovery = await rpc("server/discover");
assert.ok(discovery.supportedVersions?.includes(version), "modern version not advertised");
assert.ok(discovery.capabilities?.tools, "tools capability missing");
assert.equal(discovery._meta?.["io.modelcontextprotocol/serverInfo"]?.name, "io.ayzo/ayzo-public");
const listed = await rpc("tools/list");
assert.ok(Array.isArray(listed.tools) && listed.tools.length >= 2);
assert.ok(listed.tools.every(tool => tool.annotations?.readOnlyHint === true && tool.annotations?.destructiveHint === false), "public tool lacks read-only annotations");
const names = listed.tools.map(tool => tool.name);
for (const name of ["get_ayzo_overview", "list_ayzo_resources"]) {
  assert.ok(names.includes(name), "missing " + name);
  const result = await rpc("tools/call", { name, arguments: {} });
  assert.ok(!result.isError && result.resultType === "complete", "tool did not complete");
  const value = result.structuredContent ?? JSON.parse(result.content?.find(item => item.type === "text")?.text ?? "null");
  assert.ok(value && JSON.stringify(value).includes("https://ayzo.io"), "missing canonical public URL");
}
console.log(JSON.stringify({ protocol: version, server: "io.ayzo/ayzo-public", toolCount: names.length, names, publicMetadataCalls: 2, pass: true }, null, 2));
