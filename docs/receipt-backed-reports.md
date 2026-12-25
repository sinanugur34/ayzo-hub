# Receipt-backed reports (EVM pilot)

Pro/Advanced web EVM results may include a serverEvidenceReceipt. AnalysisActions passes it to the existing advanced-report and data-export endpoints. These endpoints validate the account, chain, normalized address, entity subject type, MAC and 24-hour validity using server configuration. A valid receipt replaces the entire client snapshot and uses a canonical address-analysis title. A supplied but invalid receipt fails the request; it cannot silently fall back to client evidence. A request without a receipt remains explicitly client-submitted, even if the caller claims otherwise.

JSON includes provenance, CSV includes a provenance row, PDF displays provenance in its header/body context, and the export metadata and checksum UI use the same classification. SHA-256 still describes the final exported bytes, not a public signature. The capture timestamp on a receipt is service issuance time, not a guarantee of provider observation time or chain finality. No raw receipt, account ID or key is included in the exported report. No additional provider calls or quota-policy changes are introduced.

The bounded JSON body reader now enforces the existing 512 KiB input limit on actual streamed bytes, including requests without Content-Length. JSON content type is required.

## Release gate

Configure a dedicated receipt key in staging and validate end-to-end paid EVM analysis and all three export formats, expiry, cross-account attempts, and legacy behavior for other networks. Confirm PDF visual rendering, offline checksum verification and no public exposure of account research. Existing history and Evidence Locker records remain client-submitted; do not upgrade them without separate persistent provenance, ownership and retention work. Asymmetric signing and public sharing are separate changes. No production deployment is claimed.
