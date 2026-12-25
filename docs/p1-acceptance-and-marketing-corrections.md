# P1 acceptance — December 25, 2026

This record is for the candidate, not a statement that production was updated.

## Verified outside source tests

- Connected Supabase project AYZO Staging: ACTIVE_HEALTHY. Read-only catalog inspection found RLS enabled and no anonymous SELECT privilege on case_saved_analyses, evidence_locker_items, evidence_snapshots, saved_analyses, and subscriptions. Locker INSERT remains granted to authenticated; UPDATE is not. Snapshots/subscriptions have no authenticated INSERT/UPDATE.
- Read-only transaction with authenticated role and a synthetic noncustomer JWT subject returned zero visible rows in saved_analyses, evidence_locker_items, evidence_snapshots, and subscriptions. This is a negative isolation check, not a positive paid-user test. No production or staging data was modified.
- Staging advisors reported leaked-password protection disabled (WARN), 10 RLS-enabled/no-policy informational findings, 10 unindexed foreign-key informational findings, and 31 auth RLS init-plan warnings. Review service-only tables before adding policies; no-policy RLS may be intentional. Prioritize indexes using observed workload, not automatic blanket changes. No provider-usage-named table was present in staging public schema; actual RPC spend/latency was not verified.
- Browser connector returned no originating browser context. No authenticated Vercel preview session or real billing sandbox purchase was performed.
- Public ayzo.io home/plans/press and privacy pages were inspected. Home and plans have 30 networks and correct paid prices, but omit the guest/account distinction and per-network Free cap. Home historical comparison is concept-only while plans/press say Historical Changes is included. Press boilerplate describes paid capabilities as being developed while its product section describes them as available. Website privacy remains dated August 2026 and calls for review before mainnet. Public app catalog and marketing coverage/methodology pages could not be retrieved by the browser source. Connected GitHub repositories contain Hub, staging keepalive, and separate mobile; WordPress site search returned no ayzo.io. Marketing publication not performed.

## Exact marketing replacement copy (apply only when source access and owner approval exist)

- Homepage and press banner: "30 supported networks · 1 guest analysis per 24 hours · 3 analyses per 24 hours with a free account · No wallet connection required."
- Free plan: "Free account: 3 analyses per rolling 24 hours, up to 2 per network. Guest access: 1 analysis per rolling 24 hours, subject to device and IP limits."
- Historical Changes: after authenticated release verification, label the visual "Illustrative example of Historical Changes, available with Pro and Advanced. A prior comparable baseline is required; unavailable evidence does not establish no change." Until verification, do not advertise the new receipt-backed workflow as live.
- Press boilerplate: "AYZO offers Free, Pro and Advanced investigation levels. Supported capabilities and evidence depth vary by network and subject." Do not announce disabled pilot features.
- Privacy owner review: confirm operator/controller legal name, address, rights contact, purposes/bases, processors/transfers, retention and backup policies, data subject request handling, mobile telemetry and deletion. Technical draft in Hub now describes optional sharing and bridge disclosure. Website notice is separate and still needs publication and legal review.

## Candidate tests

The 30-network fixture matrix checks subject normalization, account-bound receipt issuance, expiry, cross-account denial, report access, JSON/CSV exact bytes and Locker sealing. It is not a live-provider test. The separate built localhost HTTP smoke checks public routes with no secret and pilot flags off. Mobile build covers the Hub Capacitor web shell, not a native app store package. Existing billing regression tests use simulated provider events; do not charge real accounts.

Release-blocking tasks still require an isolated authenticated staging deployment, actual paid/Free test accounts, real provider cases on 30 networks, browser PDF visual and privacy verification, real payment sandbox and mobile device tests, measured RPC costs, and legal/operator approval. Do not merge or enable unvalidated pilots merely because CI passes.
