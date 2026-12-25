# Marketing catalog parity

## Live public-page review — 2026-12-25

Reviewed the rendered public pages and compared them with the Hub registries.

- `https://ayzo.io/`: the header and homepage pricing section say “3 free analyses every 24 hours” without explaining that this is the signed-in Free allowance. Guest access is one analysis per rolling 24 hours. The homepage should state the account distinction and the Free per-network cap.
- `https://ayzo.io/plans/`: the plan matrix correctly shows 3 / 25 / 90 analyses per 24 hours and the current recurring prices, but it omits Guest access (1 / rolling 24h) and the Free account maximum of 2 analyses on one network.
- `https://ayzo.io/multichain-on-chain-intelligence/`: the introduction lists all 30 live networks, but the family table represents only 19. The missing table entries are Dogecoin, TRON, XRP Ledger, Cardano, Aptos, Zcash, Algorand, Polkadot, Cosmos Hub, Injective and Hedera. HyperCore and HyperEVM remain one Hyperliquid registry network.
- `https://ayzo.io/press/`: the product section says Free, Pro and Advanced are available, while the press boilerplate says deeper Pro and Advanced capabilities “are being developed”. Replace the contradictory boilerplate with a plan-level statement and explicitly distinguish live capabilities from roadmap items.
- The homepage historical-comparison section is explicitly marked as a concept/illustrative preview. Keep that limitation until the receipt-backed workflow has passed authenticated production acceptance; do not silently turn the concept into a live-feature claim.

The current prices displayed publicly are Pro $19/month or $193.80/year and Advanced $69/month or $662/year. This revision must not change prices, billing, quotas or entitlement rules.

## Canonical Hub source

Use `https://app.ayzo.io/api/public/plans` as the public catalog source. The Hub implementation derives these fields from the canonical registries:

- `liveNetworkCount` and `liveNetworks` from `src/lib/networks/registry.ts`
- `guestAccess` and the account-plan allowances from `src/lib/guestAnalysisPolicy.ts` and `src/lib/plans/registry.ts`
- `plans`, including configured prices, features and roadmap features, from `src/lib/plans/registry.ts`

The existing build-time exporter is:

```sh
npx --no-install tsx scripts/export-marketing-catalog.ts > marketing-catalog.md
```

The exporter in `scripts/export-marketing-catalog.ts` calls `buildMarketingCatalogMarkdown()` from `src/lib/marketingCatalog.ts`. Regression coverage is in `src/lib/marketingCatalog.test.ts`. This is the intended source for network inventory, allowances, pricing and plan/roadmap status. A declared capability is not a guarantee of complete evidence for every subject or provider.

## Correct public wording

Use consistent wording across the homepage, plans page and press page:

> Guest access (no account): 1 analysis per rolling 24 hours. A signed-in Free account includes 3 analyses per rolling 24 hours, with a maximum of 2 analyses on one network.

Suggested homepage banner:

> 30 live networks · 1 guest analysis per 24 hours · 3 analyses per 24 hours with a Free account

Suggested plan summary:

> Free: 3 analyses per rolling 24 hours, up to 2 on one network. Pro: 25 analyses per 24 hours. Advanced: 90 analyses per 24 hours. Guest access is separate and includes 1 analysis per rolling 24 hours.

Suggested press boilerplate:

> AYZO offers Free, Pro and Advanced investigation plans and currently supports 30 blockchain networks. Available capabilities and evidence depth vary by network, subject and provider coverage. Features identified as roadmap are not yet available.

For the multichain page, render all 30 registry networks in the visible family table (one row per network or clearly enumerated family groups). Do not infer feature parity from network count. Preserve the current coverage/methodology explanation.

For Historical Changes, use a limitation such as:

> Historical Changes is available on eligible plans where supported evidence and a comparable prior baseline exist. Missing evidence does not establish that no change occurred.

Do not claim continuous chain monitoring. Keep illustrative visuals labelled as illustrative until the authenticated receipt-backed workflow is accepted in production.

## Marketing deployment/source access

The Vercel project `ayzo-marketing` owns `ayzo.io` and `www.ayzo.io`. Its current production deployment reports source `cli` with empty Git metadata; the connected Vercel team lists `ayzo-hub` as its Git-linked project, not `ayzo-marketing`. The Vercel deployment file tree is readable, but the connected file-content response truncates large HTML files. A WordPress site search for `ayzo.io` returned no connected site.

Therefore the public marketing source is not currently available as a complete, version-controlled working tree. Do not attempt an ad-hoc partial deployment or overwrite the production alias with an incomplete file set. First connect the actual marketing source repository or provide a complete source bundle; then apply the copy changes on a branch and use a preview deployment.

## Acceptance checklist

1. Validate catalog version, unique network IDs, `liveNetworkCount === liveNetworks.length`, and all required plan fields before rendering.
2. Confirm Guest = 1 / rolling 24h; signed-in Free = 3 / rolling 24h with at most 2 on one network; Pro = 25; Advanced = 90.
3. Confirm the public plan prices match the canonical plan registry exactly.
4. Confirm all 30 live network names appear in the multichain page's visible family table, not only in its introduction.
5. Confirm homepage, plans and press copy distinguish Guest from signed-in Free.
6. Confirm the press boilerplate no longer contradicts the current plan availability and labels roadmap features separately.
7. Update page HTML, canonical metadata, Open Graph metadata and structured data together.
8. Test the rendered pages as a signed-out visitor on desktop and mobile, including catalog API failure. On invalid/unavailable catalog data, retain the last reviewed artifact with its review date or link to Hub; never display zero networks or invented availability.
9. Keep the historical-comparison concept labelled until its separate production acceptance is complete.
10. Require a successful preview and content-parity check before any production publication. Do not change pricing, billing, quotas, access policy, database schema or secrets as part of this marketing revision.

This document records the Hub-side contract and verified public-site gaps. It does not claim that the external marketing pages have been edited or republished.
