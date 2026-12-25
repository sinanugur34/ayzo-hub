# P1 controlled production preflight — 2026-12-25

## Exact release scope

PR #173 is the single independent follow-up to the already deployed core #158/#172. It now includes the validated Polkadot relay REST default and strict account-response schema from QA commit 1625e2ac8a17a2d0eed1593ec4d6c05e665ae708. No expanded receipt, PDF, share, bridge, OFAC, MCP, bot, extension or payment pilot is included. No new dependency, price, quota, billing-provider credential, DB schema or environment-variable changes. Existing mobile source changes require separate device/store acceptance.

## Production read-only preflight

Production project ACTIVE_HEALTHY. Five selected account/billing/evidence tables have RLS enabled and zero anonymous SELECT grants. A synthetic unrelated authenticated subject returned zero visible saved analyses, Locker, snapshots and subscriptions. Two active paid subscription rows exist: no live billing tests, test purchases, or customer mutations were performed.

Production has 41 policies on the selected tables vs 31 on staging. Production migration history includes retained_data_device_boundary, billing_ordering_recovery and mainwork06_performance_hardening. Production performance advisor currently reports no auth_rls_initplan or unindexed_foreign_keys findings (26 unused-index INFO findings). Do NOT apply the staging RLS migration to production: schema/policy parity is not established and the corresponding advisor findings are already absent. No production DDL or data writes. Security advisor reports one leaked-password protection WARN and 13 RLS-enabled/no-policy INFO findings; review service-only tables rather than opening access. Auth settings and backup inventory are not available through the connected tools.

Last seven days of production telemetry: 325 recorded provider events, 325 success, three distinct networks, p95 recorded latency 61 ms, 325 with estimated units. These are observed telemetry counts, not full-network coverage, total infrastructure cost or invoices. No billing webhook events in that window; this does not establish payment availability. Existing billing and provider budget regression tests remain mandatory.

## Release gates

- Confirm latest production backup and restore availability in Supabase dashboard. Application release itself requires no schema migration. Do not apply the staging migration or any other DDL.
- Confirm production POLKADOT_SIDECAR_URL: unset uses verified Parity default; an existing override must be checked against the actual relay account schema. Do not overwrite a working private endpoint blindly.
- Confirm existing payment/analytics/Redis settings in their owner-managed secret stores; no secret values in GitHub or logs. Expanded evidence keys are not required by this limited release and expanded pilots must remain excluded. Test real payment sandbox and authenticated paid user workflow separately before changing billing or enabling expanded pilots.
- Full CI on the exact combined tree, mobile web-shell compile, one public Polkadot provider test and non-billable public production smoke. Require successful Vercel preview before merge. Last observed #173 Vercel status: deployment rate limited on 2026-12-25 at 13:39 UTC; do not bypass limits or repeatedly trigger deployments.
- Rollback baseline: current production main 51bf662260ff563896eef65c5bd114f9f494caad (Vercel deployment GJaKwESKhtF6ForpWQmfiKYRMHNi, success). On release failure restore that known deployment via owner-managed Vercel rollback, then reconcile GitHub using a normal revert PR; no force push. Verify app public catalog and actual paid workflow after rollout.
- Local Chrome consent/share test run 51795650971 passed for expanded candidate; actual physical device, production sharing/keys, marketing publication and legal approval remain separate release gates.

No backup restoration, billing, secret configuration, Vercel settings, production DB modification or publication of a pilot is performed by this record.
