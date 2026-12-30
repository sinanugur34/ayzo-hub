# AYZO Research Global — editorial program

Target: 20 languages × 50 original research topics = 1,000 article versions (not 1,000 unique studies). The target is editorial planning, not current content count or forecast of indexing, rankings or AI citations.

Initial batch: 20 index pages, six existing English research articles, twelve standalone Turkish/Spanish methodological adaptations, six summaries per index. The 17 additional languages have localized summaries, not full articles. The guides are adapted rather than literal translations, carry their source evidence and data links, and are not independently native-reviewed. Only real content routes are in sitemap and llms.txt; unknown locale/slug combinations have no fallback. Article adaptations use self-canonical URLs and link to originals; do not claim exact hreflang equivalence until full translations are reviewed. Index alternates are reciprocal. Arabic and Persian content uses RTL; application chrome remains English. No translation API purchase.

## Editorial inventory (50 topics; authored in the current branch)

### Historical ledger evidence

- Bitcoin block 170: input/output amounts — existing English research + localized guides
- Bitcoin UTXO change ambiguity — authored; see release state below
- Bitcoin fee reconstruction — authored; see release state below
- Coinbase inputs and block rewards — authored; see release state below
- Transaction confirmation and reorganizations — authored; see release state below
- Bitcoin address reuse and inference — authored; see release state below
- Bitcoin transaction batching — authored; see release state below
- Multisignature spending conditions — authored; see release state below

### Solana

- Solana bundle evidence — existing English research + localized guides
- Slot versus transaction ordering — authored; see release state below
- Instruction and inner-instruction evidence — authored; see release state below
- SPL token account versus owner — authored; see release state below
- Mint and freeze authority — authored; see release state below
- Token-2022 extensions — authored; see release state below
- Failed transaction interpretation — authored; see release state below
- Priority fees and tips — authored; see release state below

### Token distribution

- Token holder concentration — existing English research + localized guides
- Total versus circulating supply — authored; see release state below
- Top-N sample truncation — authored; see release state below
- Vault and exchange labels — authored; see release state below
- Liquidity pool ownership — authored; see release state below
- Supply changes and mint/burn — authored; see release state below
- Transfer-tax token accounting — authored; see release state below
- Decimals and raw-unit precision — authored; see release state below

### Funding and graphs

- Wallet funding provenance — existing English research + localized guides
- First-seen versus first-ever funding — authored; see release state below
- Direct versus inferred relationships — authored; see release state below
- UTXO value allocation assumptions — authored; see release state below
- EVM native versus token transfers — authored; see release state below
- Exchange funding and shared infrastructure — authored; see release state below
- Graph traversal depth and coverage — authored; see release state below
- Temporal funding paths — authored; see release state below

### Contracts and roles

- Developer and contract role history — existing English research + localized guides
- ERC-20 allowance versus ownership — authored; see release state below
- Proxy implementation history — authored; see release state below
- CREATE2 address derivation — authored; see release state below
- Contract deployment factories — authored; see release state below
- Role changes and event limitations — authored; see release state below
- Multisig authority versus participants — authored; see release state below
- Ownership renunciation and other permissions — authored; see release state below

### Cross-chain and network coverage

- Cross-chain message evidence — existing English research + localized guides
- Bridge message versus redemption — authored; see release state below
- Wrapped assets and native assets — authored; see release state below
- XRP Ledger trust lines — authored; see release state below
- Stellar issuer and trustline evidence — authored; see release state below
- Cosmos IBC packet lifecycle — authored; see release state below
- TON jetton wallet distinction — authored; see release state below
- Sui and Aptos object/account evidence — authored; see release state below

### Research quality

- Missing versus negative evidence — authored; see release state below
- Reproducible data collection and source parity — authored; see release state below

## Release requirements

Each new original research topic needs a distinct question, actual source verification, reproducible data or clearly labeled synthetic fixture, calculation or procedure, limitations and evidence-type classification. Any empirical claim needs a documented observation window and source retrieval; one provider response does not prove independent validation. Do not fabricate case histories, accuracy, recommendations or risk conclusions. Translate complete content with numeric and terminology parity, verify links, review language quality, then publish real routes. Keep placeholder topics out of sitemap, navigation and llms.txt. Measure Search Console impressions/clicks by locale path and consented referral traffic separately; do not infer AI answer visibility from search retrieval.

References: https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites ; https://developers.google.com/search/docs/specialty/international/localized-versions ; https://developers.google.com/search/docs/fundamentals/using-gen-ai-content ; https://developers.google.com/search/docs/essentials/spam-policies .

This batch extends existing PR #201 to avoid a competing release while Vercel has reported build-rate-limit. All CI and preview checks must pass on the final head before merging. No changes to production flags, payment, submitted plugin, databases or public MCP definitions.


## 50-topic release candidate (2026-12-30)

PR #202 merged at 23249eed3153d2292f87cc4b3db88a03a74566c1 after both CI runs and a READY Vercel preview passed. This branch adds the remaining 38 distinct English methodology articles, each with a source-linked method, reproducible illustrative check and limitations. Combined authored inventory: 50 topics, 74 article/guide versions (50 English, 12 Turkish, 12 Spanish), 20 language indexes, 94 research HTML routes and 49 JSON fixture routes. The 38 new topics are not translated yet. The 1,000-version target still requires 926 versions; the target does not imply indexing or AI citations. All new examples are synthetic, not independent empirical studies or live AYZO results. Arithmetic and logical checks reproduce only the specific illustrative operation, not an actual network or cryptographic execution. Sources were selected from retrieved Bitcoin, Solana, Ethereum, Wormhole, XRPL, Stellar, IBC, TON, Sui, Aptos, Uniswap and OpenZeppelin documentation; independent technical/editorial review is still needed. Release only after CI and preview validation. No placeholder locale routes, paid translation API, database changes, billing changes or submission mutation.
