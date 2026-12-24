# Privacy and publication review — 2026-12-24

This is an engineering review, not a legal compliance certification. Do not publish the proposed policy revision until the operator and applicable legal requirements have been verified.

## Verified source-code facts

- Hub optional web analytics uses a stored opt-in preference. The candidate adds a persistent settings entry, withdrawal, cross-tab preference updates, and a fail-closed storage path. Withdrawal does not delete historical events or necessary operational records. Verify Google Analytics network requests and first-party event traffic in a real browser, including after withdrawal and reload.
- Guest quota uses the signed ayzo_device cookie (configured maximum 365 days) and keyed IP/device hashes; counters are configured for 24 hours. See src/lib/freeQuota.ts.
- Automatic evidence history has a retention target of 20 baselines per account and subject; manual saved analyses are separate. See src/lib/account/evidenceSnapshots.ts and the historical-changes route. Verify actual cleanup, account deletion and backup retention before making stronger claims.
- Account deletion instructions currently identify support@ayzo.io while the general support address is contact@ayzo.io. Verify that both inboxes are monitored and confirm ownership/response procedures. Do not change the deletion contact until verified.
- Web billing uses Creem; Google Play verification exists for mobile. Review purchase-channel cancellation, refund and mandatory consumer rights with the operator. Do not infer legal identity, registered address, governing law or refund eligibility from source code alone.
- Mobile consent UI is separate; mobile withdrawal and provider behavior need their own review.

## Public site corrections (not yet deployed)

- https://ayzo.io/privacy.html contains an internal pre-launch review note despite the Hub being advertised as live. Replace it with reviewed website-facing text, link the Hub privacy notice, and confirm actual analytics preference controls before describing them.
- https://ayzo.io/ and https://ayzo.io/research/ advertise three free analyses without clearly distinguishing guest from signed-in Free. Use the canonical catalog.
- The homepage historical comparison concept wording conflicts with the plan registry's paid Evidence Change feature. Keep illustrative examples labeled, and change availability claims only after authenticated staging acceptance.
- Review https://ayzo.io/research/xrpl/ and each linked article against its current publication status and sources. The index and a finality article were publicly accessible in the review; do not assume every XRPL article remains a draft. Inventory exact URLs, actual draft markers and intended status before removing or redirecting anything. No research article was deleted or deindexed.

## Required owner/legal review

Confirm controller/operator identity and contact, relevant jurisdictions, purposes and legal bases, categories/recipients, international transfers and safeguards, retention/deletion periods (including backups), analytics and cookie behavior, rights/request procedures, complaint routes, and consumer subscription/cancellation/refund disclosures. Confirm mobile policies and account deletion requirements. Keep the existing effective date until approval and set the real publication date when releasing. No declaration of GDPR/KVKK compliance is made by this change.

Marketing source/CMS access and authenticated staging access remain unavailable; public site edits and end-to-end verification are blocked.
