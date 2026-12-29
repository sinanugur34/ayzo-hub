import { readApiBearerToken } from "./apiKeys";
import { publicApiNetworks } from "./publicApiContract";
import { isRecord } from "./validation";
import { buildCoverageEvidence } from "../coverageEvidence";
import { readJsonObjectBody } from "../requestBody";

export const MCP_PILOT_PROTOCOL = "2026-07-28";
const SERVER_INFO = { name: "io.ayzo/ayzo-advanced-key-pilot", version: "0.1.0" };
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const TOOL = {
  name: "analyze_address",
  title: "Analyze one blockchain address",
  description: "Run one existing AYZO Advanced API address analysis. Explicit user approval is required before setting confirmQuotaUse=true. The call consumes existing account quota. Results depend on network, subject, and provider coverage. Never retry automatically after an uncertain outcome. Not an identity, ownership, risk or safety verdict.",
  inputSchema: { type: "object", required: ["network", "address", "confirmQuotaUse"], additionalProperties: false, properties: {
    network: { type: "string", enum: publicApiNetworks },
    address: { type: "string", minLength: 1, maxLength: 128 },
    confirmQuotaUse: { type: "boolean", const: true },
  } },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
};
const COVERAGE_TOOL = {
  name: "describe_network_capabilities",
  title: "Declared network coverage",
  description: "Inspect the installed public network capability registry. This does not use analysis quota or establish account entitlement, actual returned evidence or provider uptime.",
  inputSchema: { type: "object", required: ["network"], properties: { network: { type: "string", enum: publicApiNetworks } }, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};

type Dependencies = {
  // This is a limited manual-key preview pilot, not the OAuth resource server.
  enabled: boolean;
  // Only the existing authenticated API handler can execute an analysis.
  analyze: (request: Request) => Promise<Response>;
  // Separate metadata auth/rate limiting; real backend authenticates each analysis itself.
  authorizeMetadata: (request: Request) => Promise<200 | 401 | 403 | 429 | 503>;
};

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
const json = (data: unknown, status = 200, extra: HeadersInit = {}) => Response.json(data, { status, headers: { ...headers, ...extra } });
const toolResult = (data: unknown, isError = false) => ({
  resultType: "complete", content: [{ type: "text", text: JSON.stringify(data) }], isError,
});
const unavailable = () => json({ error: "Not found" }, 404);

export function isMcpKeyPilotEnabled(env: { VERCEL_ENV?: string; AYZO_MCP_V2_KEY_PILOT_ENABLED?: string }) {
  // Never allow this manual-key pilot on production, even if the flag is accidentally set.
  return env.VERCEL_ENV === "preview" && env.AYZO_MCP_V2_KEY_PILOT_ENABLED === "1";
}

async function readBounded(response: Response) {
  if (!response.body) throw new Error("Missing response body");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("Response too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}

export function createMcpHttpKeyPilot(deps: Dependencies) {
  return async (request: Request): Promise<Response> => {
    if (!deps.enabled) return unavailable();
    // Server-to-server only. No CORS, cookie authentication, query credentials or browser origins.
    if (request.headers.has("origin")) return json({ error: "Browser origins are not supported by this pilot" }, 403);
    if (request.method !== "POST") return json({ error: "POST required" }, 405, { Allow: "POST" });
    if (new URL(request.url).search) return json({ error: "Query parameters are not supported" }, 400);
    const key = readApiBearerToken(request);
    if (!key) return json({ error: "Personal AYZO Advanced API key required in Authorization header" }, 401, { "WWW-Authenticate": 'Bearer realm="AYZO Advanced pilot"' });

    const parsed = await readJsonObjectBody(request);
    if (!parsed.ok) return json({ error: "Invalid or oversized JSON request" }, parsed.response.status);
    const m = parsed.body;
    const id = typeof m.id === "number" && Number.isFinite(m.id) || typeof m.id === "string" ? m.id : null;
    const rpcError = (code: number, message: string, status = 200, data?: unknown) => json({ jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } }, status);
    const rpc = (result: Record<string, unknown>) => json({ jsonrpc: "2.0", id, result: { ...result, _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO } } });
    if (m.jsonrpc !== "2.0" || id === null || typeof m.method !== "string" || !isRecord(m.params)) return rpcError(-32600, "Invalid Request", 400);
    if (Object.keys(m).some(k => !["jsonrpc","id","method","params"].includes(k))) return rpcError(-32600, "Unexpected request fields", 400);
    const params = m.params;
    const meta = params._meta;
    if (!isRecord(meta) || !isRecord(meta["io.modelcontextprotocol/clientCapabilities"])) return rpcError(-32602, "Required request metadata missing", 400);
    const version = meta["io.modelcontextprotocol/protocolVersion"];
    if (typeof version !== "string" || version !== request.headers.get("mcp-protocol-version") ||
        request.headers.get("mcp-method") !== m.method) return rpcError(-32600, "MCP header/body mismatch", 400);
    if (version !== MCP_PILOT_PROTOCOL) return rpcError(-32022, "Unsupported protocol version", 400, { supported: [MCP_PILOT_PROTOCOL], requested: version });
    if (m.method !== "tools/call" && request.headers.has("mcp-name")) return rpcError(-32600, "Unexpected Mcp-Name", 400);
    if (!["server/discover","tools/list","tools/call"].includes(m.method)) return rpcError(-32601, "Method not found");
    const isCall = m.method === "tools/call";
    if (Object.keys(params).some(k => !(isCall ? ["_meta","name","arguments"] : ["_meta"]).includes(k))) return rpcError(-32602, "Unexpected parameters");
    if (isCall && (typeof params.name !== "string" || params.name !== request.headers.get("mcp-name"))) return rpcError(-32600, "Tool header/body mismatch", 400);

    // Metadata requests are authenticated but never routed to an analysis provider.
    if (!isCall || params.name === COVERAGE_TOOL.name) {
      let status: 200 | 401 | 403 | 429 | 503;
      try { status = await deps.authorizeMetadata(request); } catch { status = 503; }
      if (status !== 200) return json({ error: "Metadata authorization unavailable or denied" }, status, status === 401 ? { "WWW-Authenticate": 'Bearer realm="AYZO Advanced pilot"' } : {});
      if (m.method === "server/discover") return rpc({ resultType: "complete", supportedVersions: [MCP_PILOT_PROTOCOL], capabilities: { tools: {} }, ttlMs: 0, cacheScope: "private" });
      if (m.method === "tools/list") return rpc({ resultType: "complete", tools: [COVERAGE_TOOL, TOOL], ttlMs: 0, cacheScope: "private" });
      const args = params.arguments;
      if (!isRecord(args) || Object.keys(args).length !== 1 || typeof args.network !== "string" || !publicApiNetworks.includes(args.network)) return rpc(toolResult({ error: "Select one supported network" }, true));
      const coverage = buildCoverageEvidence();
      return rpc(toolResult({ network: coverage.networks.find(n => n.id === args.network), scope: coverage.scope }));
    }
    if (params.name !== TOOL.name) return rpcError(-32602, "Unknown tool");
    const args = params.arguments;
    if (!isRecord(args) || Object.keys(args).length !== 3 ||
        Object.keys(args).some(k => !["network","address","confirmQuotaUse"].includes(k)) ||
        typeof args.network !== "string" || !publicApiNetworks.includes(args.network) ||
        typeof args.address !== "string" || !/^[A-Za-z0-9._:+/=-]{1,128}$/.test(args.address) ||
        args.confirmQuotaUse !== true) return rpc(toolResult({ error: "Invalid request or explicit quota-use confirmation missing" }, true));

    try {
      // No credential is accepted from tool arguments. Preserve only the existing API's IP metadata.
      const forwarded = new Headers({ Authorization: "Bearer " + key, "Content-Type": "application/json" });
      for (const name of ["x-forwarded-for","cf-connecting-ip","x-real-ip"]) {
        const value = request.headers.get(name);
        if (value) forwarded.set(name, value);
      }
      // Call the existing route in-process: no redirects, no secondary HTTP credential forwarding, no retry.
      const downstream = new Request(new URL("/api/v1/intelligence", request.url), {
        method: "POST", headers: forwarded, body: JSON.stringify({ network: args.network, address: args.address }),
      });
      const response = await deps.analyze(downstream);
      if (response.status === 401 || response.status === 403) return json({ error: "API authorization denied" }, response.status, response.status === 401 ? { "WWW-Authenticate": 'Bearer realm="AYZO Advanced pilot"' } : {});
      if (!response.ok) return rpc(toolResult({ httpStatus: response.status, error: "Analysis not completed; quota outcome may be uncertain. Do not retry automatically." }, true));
      const result = await readBounded(response);
      if (!isRecord(result) || /ayzo_live_[A-Za-z0-9_-]{43}/.test(JSON.stringify(result))) return rpc(toolResult({ error: "Response withheld; do not retry automatically." }, true));
      return rpc(toolResult(result));
    } catch {
      return rpc(toolResult({ error: "Analysis outcome uncertain. Quota may have been used. Do not retry automatically." }, true));
    }
  };
}
