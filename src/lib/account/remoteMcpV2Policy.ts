import { jwtVerify, type JWTVerifyGetKey, type CryptoKey } from "jose";
import { publicApiNetworks } from "./publicApiContract";
import { isRecord } from "./validation";

export const REMOTE_MCP_ANALYSIS_RESOURCE = "https://app.ayzo.io/api/mcp/v2";
export const REMOTE_MCP_ANALYSIS_PERMISSION = "ayzo:analysis";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

export type RemoteMcpGrant = Readonly<{ userId: string; clientId: string }>;
type Config = Readonly<{
  issuer: string;
  resource: string;
  allowedClientIds: readonly string[];
  verificationKey: CryptoKey | JWTVerifyGetKey;
}>;

// The issuer, resource and key resolver must come from reviewed server configuration, never token claims.
// The provider must issue a resource-bound access token with client-specific permission claims.
// Ordinary Supabase sessions and general OAuth profile scopes do not qualify.
export function createRemoteMcpGrantVerifier(config: Config) {
  const issuer = new URL(config.issuer);
  const resource = new URL(config.resource);
  if (issuer.protocol !== "https:" || resource.protocol !== "https:" ||
      issuer.username || issuer.password || resource.username || resource.password ||
      issuer.search || issuer.hash || resource.search || resource.hash ||
      config.allowedClientIds.length === 0 || config.allowedClientIds.some(id => !id || id.length > 256)) {
    throw new Error("Invalid reviewed OAuth resource configuration");
  }
  const allowedClients = new Set(config.allowedClientIds);
  return async (authorization: string | null): Promise<RemoteMcpGrant | null> => {
    const token = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(authorization ?? "")?.[1];
    if (!token || token.length > 8192) return null;
    try {
      const options = {
        issuer: config.issuer,
        audience: config.resource,
        algorithms: ["ES256", "RS256"],
        requiredClaims: ["iss", "aud", "sub", "iat", "exp"],
        maxTokenAge: "10m",
        clockTolerance: 5,
      };
      const verified = typeof config.verificationKey === "function"
        ? await jwtVerify(token, config.verificationKey, options)
        : await jwtVerify(token, config.verificationKey, options);
      const p = verified.payload;
      // Require the access token to be bound only to this resource; no generic "authenticated" audience.
      if (p.aud !== config.resource || typeof p.sub !== "string" || !UUID.test(p.sub) ||
          p.role !== "authenticated" || typeof p.client_id !== "string" || !allowedClients.has(p.client_id) ||
          !Array.isArray(p.ayzo_permissions) || !p.ayzo_permissions.includes(REMOTE_MCP_ANALYSIS_PERMISSION)) return null;
      return Object.freeze({ userId: p.sub, clientId: p.client_id });
    } catch { return null; }
  };
}

type AnalysisInput = Readonly<{ network: string; address: string }>;
type Dependencies = {
  verifyGrant: (authorization: string | null) => Promise<RemoteMcpGrant | null>;
  // Must re-check current entitlement and revocation on every call in the real server integration.
  authorizeCurrentAccount: (grant: RemoteMcpGrant) => Promise<boolean>;
  // Must reuse the existing account quota, network/address validation, load guard, refund policy and engine.
  executeOnce: (grant: RemoteMcpGrant, input: AnalysisInput) => Promise<unknown>;
};
type DispatchResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: 400 | 401 | 403 | 503; code: string };

// Isolated, non-routed policy core. It is not an enabled MCP server or an OAuth issuer.
export function createRemoteMcpAnalysisPolicy(deps: Dependencies) {
  return async (authorization: string | null, args: unknown): Promise<DispatchResult> => {
    let grant: RemoteMcpGrant | null;
    try { grant = await deps.verifyGrant(authorization); }
    catch { return { ok: false, status: 503, code: "AUTHORIZATION_UNAVAILABLE" }; }
    if (!grant) return { ok: false, status: 401, code: "RESOURCE_ACCESS_TOKEN_REQUIRED" };
    if (!isRecord(args) || Object.keys(args).length !== 3 ||
        Object.keys(args).some(key => !["network", "address", "confirmQuotaUse"].includes(key)) ||
        typeof args.network !== "string" || !publicApiNetworks.includes(args.network) ||
        typeof args.address !== "string" || !/^[A-Za-z0-9._:+/=-]{1,128}$/.test(args.address) ||
        args.confirmQuotaUse !== true) return { ok: false, status: 400, code: "INVALID_ANALYSIS_REQUEST_OR_CONFIRMATION" };
    try {
      if (!await deps.authorizeCurrentAccount(grant)) return { ok: false, status: 403, code: "CURRENT_ACCOUNT_NOT_AUTHORIZED" };
    } catch { return { ok: false, status: 503, code: "ENTITLEMENT_UNAVAILABLE" }; }
    try {
      const value = await deps.executeOnce(grant, { network: args.network, address: args.address });
      if (!isRecord(value)) return { ok: false, status: 503, code: "UNEXPECTED_ANALYSIS_RESULT_NO_RETRY" };
      const serialized = JSON.stringify(value);
      if (Buffer.byteLength(serialized, "utf8") > MAX_RESPONSE_BYTES || /ayzo_live_[A-Za-z0-9_-]{43}/.test(serialized) ||
          (authorization && serialized.includes(authorization.slice(7)))) return { ok: false, status: 503, code: "RESPONSE_WITHHELD_NO_RETRY" };
      return { ok: true, data: JSON.parse(serialized) as Record<string, unknown> };
    } catch {
      // A quota may already have been consumed. Do not retry or echo upstream errors/credentials.
      return { ok: false, status: 503, code: "ANALYSIS_OUTCOME_UNCERTAIN_NO_RETRY" };
    }
  };
}
