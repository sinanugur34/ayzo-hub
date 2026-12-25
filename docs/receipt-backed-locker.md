# Receipt-backed Evidence Locker (EVM pilot)

Evidence Locker remains an Advanced-only account feature. When a valid server receipt is supplied, the existing locker endpoint checks ownership of the saved analysis and verifies the receipt against its network, entity type and address. Only the server engine snapshot becomes the authenticated payload; saved-analysis title, notes and mutable data are not included in that authenticated snapshot. The source saved-analysis ID is retained.

The server seals the stored snapshot using a dedicated HMAC-SHA-256 key, with the account ID, locker item ID and saved-analysis ID bound into the MAC. It records the original receipt issuance time and the lock time. The short-lived receipt itself is not persisted. On retrieval, the server checks the original canonical SHA-256 hash and then the seal. A receipt must be valid when locking, but the stored seal remains checkable after receipt expiry as long as its key remains available. This is not a public signature, independent blockchain verification, an encryption mechanism or a guarantee of write-once storage.

## Trust boundaries and configuration

The existing database grants permit authenticated Advanced users to insert their own locker rows directly. Accordingly, neither a matching stored hash nor any user-supplied provenance label is enough to authenticate a row. Only a valid seal bound to the actual row identity can produce the server-authenticated label. Legacy records remain unverified; no automatic upgrades or changes to old rows. A duplicate lock leaves the existing item untouched. The account panel supports retrieval and private JSON download; the JSON wrapper is not the exact byte sequence hashed by the stored canonical snapshot hash.

Set AYZO_EVIDENCE_LOCKER_KEY to a separately generated random 32-byte key encoded as 64 lowercase hex characters; never reuse AYZO_EVIDENCE_RECEIPT_KEY. Both keys must exist when locking a receipt. Use isolated staging secrets. Do not rotate or discard locker keys without a retention/key-version strategy; old sealed items otherwise become unverifiable. Never expose secrets or research records to logs or public URLs. Account deletion, retention and backup policies remain unchanged.

No database migration is required for this candidate: the existing JSONB payload stores the sealed envelope and existing row-level policies continue to apply. This does not prevent direct unverified inserts or replay of an identical previously sealed row after deletion. Restricting direct writes, stronger persistent records, key rotation, and independent signatures are follow-up work.

## Release gates

- Confirm actual staging RLS access, Advanced entitlement, revoked device behavior, duplicate handling, cross-account read/delete denial, direct forged row classification and saved-analysis subject binding.
- Verify valid receipt locking, receipt expiry, missing keys, altered data and copied seals; confirm retrieval after the original receipt expires.
- Verify old hash compatibility, private JSON download, no leak of receipt/key and account deletion cleanup.
- No database queries or schema changes were run against production. The connected staging database and browser tests remain unverified.
