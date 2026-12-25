# Server-produced evidence receipt pilot

Existing automatic history is client-submitted evidence stored with a server timestamp. It is not independently authenticated analysis output. This pilot adds a distinct path: the authenticated paid web EVM analysis route can issue an account-bound HMAC receipt from actual engine output, after successful analysis. It never signs a snapshot supplied to an account endpoint.

The receipt is a base64url-encoded bounded snapshot with chain, normalized EVM subject, issue time and expiration (24 hours), plus HMAC-SHA-256. The account ID is bound into the MAC rather than included in the encoded data. The encoded snapshot is not encrypted. Treat it as private research data; never log it or place it in a URL.

Configure a dedicated randomly generated 32-byte key encoded as 64 lowercase hex characters in AYZO_EVIDENCE_RECEIPT_KEY, separately per environment. Never reuse another signing secret or expose the key to client code. Without this configuration no receipts are issued, and the verification endpoint reports unavailable. Changing the key invalidates existing receipts; rotation and multi-key verification require a future policy.

POST /api/account/evidence-receipt with JSON fields network, address and receipt (the object returned in serverEvidenceReceipt). Existing authenticated account/device and Pro/Advanced checks apply. The server rejects invalid, altered, expired and cross-account or cross-subject receipts. It returns the bounded authenticated snapshot without making a new provider request.

This authenticates issuance by the AYZO service under a private symmetric key. It does not independently prove blockchain facts, finality, ownership, or provider accuracy. It is not a publicly verifiable digital signature. No database migration, additional RPC requests or changes to analysis quotas are required by this pilot.

## Remaining acceptance

- Configure the dedicated key in staging only; test real paid accounts, revoked devices, guest/free accounts, receipt expiration and key rotation behavior.
- Confirm EVM engine coverage and transaction/deployment references retained in the snapshot; full per-finding source references and actual provider observation timestamps are not added by this pilot. The receipt timestamp means service issuance.
- Integrate the receipt into the client report/history workflows only after review. Existing CSV/JSON/PDF reports remain explicitly client-submitted. Never silently upgrade their provenance.
- Extend to other networks and mobile after chain-specific subject normalization and source contracts are validated. Design persistent server-owned records and independent signature/key policy separately.
