import { NETWORKS } from "../networks/registry";

export const publicApiNetworks: readonly string[] = Object.values(NETWORKS).filter(n => n.status === "live").map(n => n.id);

const errorResponse = (description: string) => ({
  description, content: { "application/json": { schema: {
    type: "object", required: ["error"], properties: { error: { type: "string" }, code: { type: "string" } },
    additionalProperties: true,
  } } },
});

export function buildPublicApiContract() {
  return {
    openapi: "3.1.0",
    info: { title: "AYZO Intelligence API", version: "1.0.0",
      description: "Bounded on-chain evidence. Coverage varies by chain, subject and provider. No risk, ownership or identity verdict." },
    servers: [{ url: "https://app.ayzo.io" }],
    paths: {
      "/api/v1/intelligence": {
        post: {
          operationId: "analyzeAddress", summary: "Analyze an address on a supported network",
          description: "Requires an active Advanced account API key. Consumes existing analysis quota; do not automatically retry after an uncertain outcome.",
          security: [{ ayzoBearer: [] }],
          requestBody: { required: true, content: { "application/json": { schema: {
            type: "object", required: ["network", "address"], properties: {
              network: { type: "string", enum: publicApiNetworks },
              address: { type: "string", minLength: 1, description: "Address for the selected chain; chain-specific validation applies." },
            },
          } } } },
          responses: {
            "200": { description: "Engine-specific bounded analysis result and API quota metadata. Module availability varies.",
              content: { "application/json": { schema: { type: "object", additionalProperties: true, properties: {
                api: { type: "object", additionalProperties: true },
              } } } } },
            "400": errorResponse("Invalid request or address"),
            "401": errorResponse("Missing, invalid or revoked API key"),
            "403": errorResponse("Advanced API access required"),
            "413": errorResponse("Request too large"),
            "415": errorResponse("JSON content type required"),
            "429": errorResponse("Quota, rate limit or concurrent analysis limit"),
            "503": errorResponse("Service, entitlement or provider unavailable"),
            "500": errorResponse("Analysis failed"),
            default: errorResponse("Other engine-specific error"),
          },
        },
      },
      "/api/public/plans": { get: {
        operationId: "getPublicCatalog", summary: "Public plan and network catalog",
        security: [], responses: { "200": { description: "Versioned registry-derived public catalog",
          content: { "application/json": { schema: { type: "object", additionalProperties: true } } } } },
      } },
      "/api/public/evidence-key": { get: {
        operationId: "getEvidenceVerificationKey", summary: "Current detached-signature public key",
        security: [], responses: { "200": { description: "Current Ed25519 public key and fingerprint",
          content: { "application/json": { schema: { type: "object", required: ["keyId", "algorithm", "publicKeyPem"],
            properties: { keyId: { type: "string" }, algorithm: { const: "Ed25519" }, publicKeyPem: { type: "string" } } } } } },
          "503": errorResponse("Signing key unavailable") },
      } },
    },
    components: { securitySchemes: { ayzoBearer: { type: "http", scheme: "bearer", description: "AYZO Advanced API key. Never put the key in a URL." } } },
  };
}
