# Final integration release candidate

This branch extends PRs #168 and #169. No production deployment or feature activation is implied by these commits.

## Scope
- Server-generated account-bound receipts across the live network registry, with chain-specific subject validation. Historical snapshot coverage remains bounded; unavailable metrics are not independent evidence. Solana client-enriched token metadata is not authenticated unless returned by the server engine itself.
- Evidence Locker capability links: 24-hour expiry, explicit disclosure consent, owner-only creation and revocation, sealed snapshot verification, token hashes in Redis, minimal public projection. A recipient can retain copies; revocation prevents future retrieval, not copying. Share viewer disables initial client telemetry; request-body collection is disabled in Sentry configuration. Verify telemetry and URL handling in an actual browser before enabling.
- ERC-1167 exact clone and EIP-7702 indicator observations from existing EVM runtime bytecode. This is not a full proxy, ownership, access-control or contract-security audit.
- Wormholescan transaction-correlation pilot for a restricted list of supported chains, not complete cross-chain fund tracing or finality proof.
- OFAC SDN legacy XML exact-address screening pilot for XBT, ETH, LTC and XRP. Operator-imported recent official dataset only. No match is not clearance; not a comprehensive sanctions service.
- Personal Telegram worker and unpacked browser extension using an existing Advanced API key and existing quotas. Explicit confirmation before analysis. No group bot, automatic retry, publishing, custody, or new billing.

## Required staging acceptance (release blocking)
1. Reconcile stacked PRs in dependency order; CI must pass on the exact combined merge candidate. Do not deploy incomplete stacks.
2. Generate independent receipt and Locker HMAC keys and an Ed25519 signing key through the production secret manager; configure and verify public-key distribution/rotation. Never paste keys in source, tickets or messages.
3. Test authenticated, unauthorized, wrong-account, expired, modified and revoked receipts/shares against isolated staging. Run representative real provider cases for every live network and inspect actual coverage.
4. Verify Supabase ownership boundaries, Redis isolation, quotas, feature entitlements, report generation and mobile/browser rendering. Check share-page telemetry, referrer and request-body redaction, including navigation and errors.
5. Keep AYZO_EVIDENCE_SHARE_ENABLED, AYZO_BRIDGE_TRACE_ENABLED and AYZO_OFAC_SCREENING_ENABLED unset until their acceptance checks pass. Verify provider contract against real Wormholescan responses before enabling. No external provider disclosure without consent.
6. Obtain current official OFAC legacy SDN XML from the official Sanctions List Service; record actual retrieval time and review completeness and identifiers. Use scripts/build-ofac-screening.py and scripts/publish-ofac-screening.ts for offline normalization and validation; publication script only permits explicit preview. Review legal and operational requirements before production ingestion/refresh.
7. Telegram: privately provision a bot token, owner chat ID and personal Advanced API key per script configuration; test with a dedicated bot and no queued chargeable commands. Extension: inspect permissions and load unpacked integrations/browser-extension in a test profile; verify API host access, no credential persistence and quota confirmation. No store publication.
8. x402 is a separate payment release gate: no production route or pricing changes without approved recipient, amount, asset/network, facilitator, settlement verification, replay/idempotency, quota policy, refunds and testnet acceptance. Existing subscriptions remain unchanged.
9. Marketing-site synchronization and publication require access to its separate source repository and authenticated staging. Verify landing page network counts, free/guest quotas and claims against the canonical catalog.

## Source references
- https://eips.ethereum.org/EIPS/eip-1167
- https://eips.ethereum.org/EIPS/eip-7702
- https://wormholescan.io/
- https://ofac.treasury.gov/sanctions-list-service
- https://core.telegram.org/bots/api
- https://docs.cdp.coinbase.com/x402/
