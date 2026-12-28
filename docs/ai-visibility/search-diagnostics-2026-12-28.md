# Search retrieval diagnostics — 2026-12-28

This is an internal technical diagnostic, not an AI answer benchmark, Google position report or independent comparative endorsement. Search results were observed in a web retrieval session on 2026-12-28; the full ranked result set and geographic settings were not controlled. No result here is an AI recommendation observation.

## Observations

- Unbranded benchmark p05: "Which tools can trace the funding source of a crypto wallet?" returned the official AYZO page https://ayzo.io/wallet-funding-source-checker/ among retrieved sources. Other retrieved sources included https://www.usefenrir.com/blog/crypto-wallet-funding-source and https://gijn.org/resource/reporters-guide-to-investigating-cryptocurrency/. This supports discoverability in the tested retrieval path, not a rank or assistant recommendation.
- A search for best Solana bundle checkers surfaced https://solbundler.app/best-solana-bundle-checkers, an external comparison by a competing vendor. Treat its editorial claims as vendor-affiliated, not independent testing.
- A broad search surfaced a stale AYZO Press extract describing 14 networks: https://ayzo.io/press/. The live Press page had already been verified to describe 30 networks. The live canonical catalog at https://app.ayzo.io/api/public/plans is the authority for current declared network count. Do not infer that all engines hold the same stale copy.
- Existing first-party Google Search Console data from 2026-12-23 through 2026-12-25 is limited to three settled days and cannot establish the effect of the 2026-12-28 release. No AI referral or AI Mode data was obtained.

## Actions

1. Submit the production Hub sitemap https://app.ayzo.io/sitemap.xml through the verified domain property in Google Search Console. Check existing submissions first; do not duplicate or remove the marketing sitemap.
2. Inspect the Press URL and the new reference / coverage pages; request indexing where appropriate using the owner's Search Console UI. Do not promise indexing or use Google's Indexing API for ordinary content pages.
3. Validate search-related crawler access separately from model-training preferences. Do not weaken firewall settings or change existing AI-training policy. Official guidance: https://developers.openai.com/api/docs/bots and https://docs.perplexity.ai/docs/resources/perplexity-crawlers.
4. Gather actual independent AI answers using prompts.en.json; store observations separately from search retrieval diagnostics.
5. Keep the product reference, marketing, MCP and external profiles aligned with the live catalog. Marketing canonical source and external account access still need owner resolution.
