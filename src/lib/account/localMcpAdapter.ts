import { publicApiNetworks } from "./publicApiContract";
import { buildCoverageEvidence } from "../coverageEvidence";
import { isValidApiKeyToken } from "./apiKeys";
import { isRecord } from "./validation";

const PROTOCOL = "2025-11-25";
const API_URL = "https://app.ayzo.io/api/v1/intelligence";
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const tools = [
  { name: "list_networks", description: "List the networks in this installed AYZO catalog. No network request or analysis quota use.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: "describe_network_capabilities", description: "Read the installed public network capability registry before a quota-consuming analysis. Declared capabilities do not guarantee returned evidence, current provider health or account entitlement.",
    inputSchema: { type: "object", required: ["network"], properties: { network: { type: "string", enum: publicApiNetworks } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "analyze_address", description: "Run an AYZO Advanced address analysis. Consumes existing analysis quota. Obtain user approval before setting confirmQuotaUse=true. Results are bounded evidence, not identity or risk verdicts.",
    inputSchema: { type: "object", required: ["network", "address", "confirmQuotaUse"], additionalProperties: false, properties: {
      network: { type: "string", enum: publicApiNetworks },
      address: { type: "string", minLength: 1, maxLength: 128 },
      confirmQuotaUse: { const: true },
    } }, annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true } },
];
const toolResult = (text: string, isError = false) => ({ content: [{ type: "text", text }], ...(isError ? { isError: true } : {}) });

async function readBounded(response: Response): Promise<string> {
  if (!response.body) throw Error("Missing response body");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) { await reader.cancel(); throw Error("Response exceeds adapter limit"); }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function createLocalMcpAdapter(config: { apiKey?: string; fetcher?: typeof fetch }) {
  let initialized = false;
  let negotiated = false;
  const fetcher = config.fetcher ?? fetch;

  return async (message: unknown) => {
    const m = isRecord(message) ? message : {};
    const id = typeof m.id === "string" || typeof m.id === "number" ? m.id : null;
    const error = (code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });
    const result = (value: unknown) => ({ jsonrpc: "2.0", id, result: value });
    if (m.jsonrpc !== "2.0" || typeof m.method !== "string") return error(-32600, "Invalid Request");
    if (!Object.prototype.hasOwnProperty.call(m, "id")) {
      if (m.method === "notifications/initialized" && negotiated) initialized = true;
      return undefined;
    }
    if (id === null) return error(-32600, "Invalid Request id");
    if (m.method === "initialize") {
      if (negotiated || !isRecord(m.params) || typeof m.params.protocolVersion !== "string") return error(-32602, "Invalid initialize");
      negotiated = true;
      return result({ protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: { name: "ayzo-local", version: "1.0.0" } });
    }
    if (m.method === "ping") return result({});
    if (!initialized) return error(-32000, "Initialize the legacy MCP session first");
    if (m.method === "tools/list") return result({ tools });
    if (m.method !== "tools/call") return error(-32601, "Method not found");
    if (!isRecord(m.params) || typeof m.params.name !== "string") return error(-32602, "Invalid tool request");
    const args = m.params.arguments === undefined ? {} : m.params.arguments;
    if (!isRecord(args)) return error(-32602, "Invalid arguments");
    if (m.params.name === "list_networks") {
      return result(Object.keys(args).length === 0
        ? toolResult(JSON.stringify({ source: "installed registry", networks: publicApiNetworks }))
        : toolResult("Unexpected arguments.", true));
    }
    if (m.params.name === "describe_network_capabilities") {
      if (Object.keys(args).length !== 1 || typeof args.network !== "string" || !publicApiNetworks.includes(args.network)) {
        return result(toolResult("Select one supported network.", true));
      }
      const coverage = buildCoverageEvidence();
      const network = coverage.networks.find(n => n.id === args.network);
      return result(toolResult(JSON.stringify({ network, source: "installed product registry", scope: coverage.scope,
        analysis: { tool: "analyze_address", requiresAdvancedKey: true, consumesQuota: true, requiresConfirmation: true },
        limitations: "Historical account baselines and private saved investigations are not exposed by this adapter." })));
    }
    if (m.params.name !== "analyze_address") return error(-32602, "Unknown tool");
    if (Object.keys(args).some(k => !["network", "address", "confirmQuotaUse"].includes(k)) ||
        typeof args.network !== "string" || !publicApiNetworks.includes(args.network) ||
        typeof args.address !== "string" || !/^[A-Za-z0-9._:+/=-]{1,128}$/.test(args.address) ||
        args.confirmQuotaUse !== true) return result(toolResult("Invalid network/address or missing explicit quota-use confirmation.", true));
    if (!isValidApiKeyToken(config.apiKey)) return result(toolResult("Configure a personal AYZO Advanced API key in the local process environment.", true));

    try {
      const response = await fetcher(API_URL, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(120_000),
        headers: { Authorization: "Bearer " + config.apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({ network: args.network, address: args.address }),
      });
      if (!response.ok) return result(toolResult("AYZO API returned HTTP " + response.status + ". No automatic retry; check entitlement, quota or service availability.", true));
      const data = JSON.parse(await readBounded(response));
      if (!isRecord(data)) return result(toolResult("Unexpected API response. Quota may have been used.", true));
      const serialized = JSON.stringify(data);
      if (serialized.includes(config.apiKey)) return result(toolResult("Unexpected credential in upstream response. Response withheld.", true));
      return result(toolResult(serialized));
    } catch {
      return result(toolResult("Analysis response unavailable. Quota may have been used; do not automatically retry.", true));
    }
  };
}
