# P1 controlled follow-up

Previous core release #158/#172: main commit 51bf662260ff563896eef65c5bd114f9f494caad, main Quality Gate 51792889814 and Vercel deployment GJaKwESKhtF6ForpWQmfiKYRMHNi succeeded.

This release includes the already-reviewed web consent controls and canonical marketing catalog from #161/#162, paid report API availability/account binding guards and bounded request parsing from #171 adapted to current production CSV/JSON endpoints, and mobile consent-storage failure handling. It intentionally excludes the unreviewed legal-policy revision, SEO sender integration, PDF/receipt/share pilots, and new providers. No quota, price, schema, API-key or secret changes. Mobile web shell compilation is not Android/iOS distribution.

The public smoke script performs read-only HTTP and CORS checks against app.ayzo.io; reported latency is only HTTP latency from the runner, not chain RPC cost or latency.

Remaining release gates: real provider cases for all networks, authenticated paid session and payment sandbox, actual browser privacy and PDF checks, independently configured signing keys, actual mobile devices, marketing source access, legal/operator review. Do not enable pilots or claim these were tested solely because fixture tests pass. Web and mobile preference persistence can fail; session-local blocking does not guarantee the stored grant is removed on reload, and a failed native SDK operation is reported as unconfirmed. Existing analytics events are not erased.
