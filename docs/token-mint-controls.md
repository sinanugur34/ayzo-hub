# Solana mint controls

Existing getAccountInfo jsonParsed response is reused. Verify actual owner program (legacy SPL Token or Token-2022), required mint fields and explicit null/address authority states before accepting the mint. The optional mintControls object contains reported extension configuration, bounded selected fields, RPC context slot if available, and unassessed extension names. Missing/invalid fields are unavailable, not revoked or absent. Token-2022 parsed evidence is always partial; an empty parsed list is not a safety guarantee. Fee schedules are shown separately with epochs and raw caps, not asserted to be the current effective transfer fee. No transfer simulation, custom hook inspection, raw TLV cross-check, or risk/identity score is implemented. No additional RPC request.

References: https://solana.com/developers/docs/tokens/extensions and https://github.com/anza-xyz/agave/blob/master/account-decoder/src/parse_token_extension.rs.

Before release validate representative legacy and Token-2022 mints on staging, malformed or unsupported extension data, real provider parsing, and actual UI rendering. Existing report provenance and quotas remain unchanged. EVM contract controls, cross-chain tracing, sanctions, and remaining integrations are not covered by this change.
