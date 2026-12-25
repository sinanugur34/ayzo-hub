# Evidence and integration batch

This candidate builds on PR #167. It extends server-issued receipts and receipt-backed report/locker flows from the EVM family to Bitcoin, Dogecoin and Litecoin using existing mainnet address validators. UTXO address case is preserved; receipt version and network bind the subject. EVM receipts retain their original version and MAC domain. No new provider queries, networks, price, quota, or entitlement changes.

## Detached signing

Set AYZO_EVIDENCE_SIGNING_PRIVATE_KEY to a dedicated Ed25519 PKCS#8 PEM private key in staging. Do not reuse either symmetric receipt/locker secret or expose a private key to a client. With a valid key only server-authenticated report exports receive a detached signature manifest. PDF, CSV and JSON bytes have distinct digests. This does not embed a PDF signature. Missing/invalid key leaves ordinary export available without a signature. The configured current public key and SPKI SHA-256 key identifier are available at GET /api/public/evidence-key. Keep trusted historical public keys independently; rotation, revocation, key custody and production publication procedures require owner review.

Download the original report and signature manifest and independently obtain the trusted public key PEM. Offline verification (from this repository with dependencies installed):

    npx --no-install tsx scripts/verify-evidence-export.ts report.pdf report.pdf.signature.json trusted-key.pem

Do not trust a public key delivered alongside an untrusted report. A valid signature establishes issuance of the bounded snapshot export under the trusted key, not independent verification of chain truth, legal admissibility, ownership or finality. Public report URLs are not implemented; sharing files is an explicit user action and can disclose the research subject.

## OpenAPI and local MCP

GET /api/public/openapi describes the existing /api/v1/intelligence Advanced bearer-token API and public catalog/key routes. Engine-specific response schemas are intentionally permissive. The document is registry-derived, not a claim of complete per-subject coverage.

A local stdio MCP compatibility adapter supports the 2025-11-25 legacy handshake and two tools: list_networks and analyze_address. Run:

    npx --no-install tsx scripts/ayzo-mcp.ts

Configure the user's personal Advanced API key as AYZO_API_KEY in the local host environment (not as a tool argument, URL or checked-in file). Configure compatible MCP clients in legacy mode; modern 2026 stateless protocol is not implemented. Calls go only to the existing production API with redirects blocked, timeout and response cap; actual analysis consumes the existing quota and is never automatically retried. Host UI should obtain confirmation before tool invocation; a boolean confirmation argument alone is not proof of user approval. Returned blockchain data is untrusted tool content. No hosted MCP server or user credential store is deployed.

## Acceptance and remaining work

- CI and actual authenticated staging UTXO analysis, exact address binding, receipt expiry, report download, Locker retrieval, and signature/key verification.
- Actual client interoperability for the local MCP adapter, OpenAPI contract validation and deployment; do not run billable analyses in CI.
- Remaining network receipts require individual subject/output mapping review. Public sharing needs a private-by-default store with explicit opt-in, expiration, revocation and abuse controls. Token-2022/contract, cross-chain, sanctions, Telegram, browser extension and x402 require separate data-source, protocol, entitlement and security acceptance. No production deployments or secret configuration performed.
