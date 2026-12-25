# Marketing catalog parity

## Verified public-page review — 2026-12-24

- https://ayzo.io/ and https://ayzo.io/plans/ list 30 networks; the current plans page matches the registry's recurring prices and overall quotas.
- https://ayzo.io/multichain-on-chain-intelligence/ lists 30 networks in its introduction, but its family table covers only 19 registry networks (HyperCore and HyperEVM are one Hyperliquid registry entry). Missing: Dogecoin, TRON, XRP Ledger, Cardano, Aptos, Zcash, Algorand, Polkadot, Cosmos Hub, Injective and Hedera.
- https://ayzo.io/press/ already says 30 and lists paid plans as available. Its press boilerplate still describes deeper Pro and Advanced as being developed; distinguish registry-enabled features from roadmap and unverified production acceptance.
- The general free-allowance messages should explicitly distinguish Guest (one per rolling 24h) from signed-in Free (three, at most two on one network). Avoid advertising three guest analyses.
- Historical Changes is plan-enabled for Pro and Advanced, subject to supported evidence and available baselines. Do not describe it as continuous chain monitoring or imply that missing evidence means no change.

## Single source of truth

Use the existing public catalog endpoint `https://app.ayzo.io/api/public/plans`. The release candidate extends it with `liveNetworks`; do not assume the new field exists in production before deployment.

For SEO-visible content use a server/build-time render or regenerate static content from the same registry. After installing dependencies, run:

```sh
npx --no-install tsx scripts/export-marketing-catalog.ts > marketing-catalog.md
```

The export includes all live networks, declared capabilities, Guest/Free separation, exact configured pricing and feature IDs with plan/roadmap statuses. It does not expose providers, credentials, users or per-request evidence. Feature IDs can be mapped to reviewed display labels in the marketing template. Never convert a declared capability into a Full coverage claim.

For independently deployed marketing pages: validate version, unique network IDs, count/list agreement, required plan fields and feature/roadmap separation. On an unavailable or invalid catalog keep the last reviewed build artifact with its date, or link to Hub rather than claiming zero networks or inventing availability. Update HTML and structured data together. Do not inject API text as raw HTML. Do not change prices, billing or access policies through marketing content.

## Publication checklist

1. Deploy and validate the Hub catalog candidate in staging; check guest, Free and paid access.
2. Connect the actual ayzo.io source or CMS, render the complete table, use account-specific allowances, and reconcile press copy, plan matrix and SEO metadata.
3. Check all affected pages rendered as a signed-out visitor, including mobile and missing API handling.
4. Publish only verified product claims and record the real review date; retain the existing coverage methodology.
5. Review privacy policy, draft articles and the first-party handoff separately.

The marketing site source/CMS was not accessible from the current connection. This is the Hub-side generator and publishing contract, not a claim that the public marketing pages were edited.
