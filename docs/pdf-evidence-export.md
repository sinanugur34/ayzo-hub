# PDF evidence export candidate

The existing paid data-export route accepts PDF in addition to CSV/JSON. It builds the same bounded report, renders a paginated A4 PDF using a pinned pdfmake candidate and packaged Roboto fonts, and returns base64 only as transport. SHA-256 and byte length describe the decoded PDF bytes, not the base64. The browser verifies those bytes before download and offers a detached checksum. No remote URL resources are allowed by the renderer.

PDF input is bounded to 64 KiB of serialized report data and output to 4 MiB. Text outside the supported Latin display range is explicitly represented as code points, not silently dropped. Preserve JSON for exact machine-readable values. PDF rendering failure leaves CSV/JSON available. Existing entitlements and quotas are unchanged.

## Before release

- Recover the exact npm-generated package-lock.json from isolated candidate CI, verify the blob hash, commit it and rerun the ordinary quality gate. The candidate branch deliberately has a pending lockfile until this step; do not merge it.
- Confirm actual PDF bytes, pagination, text extraction and visual rendering of Turkish characters, long addresses and multi-page findings; exercise browser downloads in authenticated staging.
- Validate bundled fonts in deployed Node runtime, no external requests, bounded resource consumption, failure handling, and unchanged paid/free access.
- Confirm the original export and detached SHA-256 match offline. A matching digest is not a digital signature or proof of on-chain facts.

## Provenance

The current source snapshot is client-submitted. The renderer and checksum do not establish evidence authenticity. Server-owned evidence with subject binding and source references, signed manifests and key management remain separate work. Do not claim a verified blockchain record or legal admissibility.
