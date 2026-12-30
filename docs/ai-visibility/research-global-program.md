# AYZO Research Global — editorial program

Target: 20 languages × 50 original research topics = 1,000 article versions (not 1,000 unique studies). The target is editorial planning, not current content count or forecast of indexing, rankings or AI citations.

Initial batch: 20 index pages, six existing English research articles, twelve standalone Turkish/Spanish methodological adaptations, six summaries per index. The 17 additional languages have localized summaries, not full articles. The guides are adapted rather than literal translations, carry their source evidence and data links, and are not independently native-reviewed. Only real content routes are in sitemap and llms.txt; unknown locale/slug combinations have no fallback. Article adaptations use self-canonical URLs and link to originals; do not claim exact hreflang equivalence until full translations are reviewed. Index alternates are reciprocal. Arabic and Persian content uses RTL; application chrome remains English. No translation API purchase.

## Editorial backlog (50 topics; six existing)

### Historical ledger evidence

- Bitcoin block 170: input/output amounts — existing English research + localized guides
- Bitcoin UTXO change ambiguity — planned, not published
- Bitcoin fee reconstruction — planned, not published
- Coinbase inputs and block rewards — planned, not published
- Transaction confirmation and reorganizations — planned, not published
- Bitcoin address reuse and inference — planned, not published
- Bitcoin transaction batching — planned, not published
- Multisignature spending conditions — planned, not published

### Solana

- Solana bundle evidence — existing English research + localized guides
- Slot versus transaction ordering — planned, not published
- Instruction and inner-instruction evidence — planned, not published
- SPL token account versus owner — planned, not published
- Mint and freeze authority — planned, not published
- Token-2022 extensions — planned, not published
- Failed transaction interpretation — planned, not published
- Priority fees and tips — planned, not published

### Token distribution

- Token holder concentration — existing English research + localized guides
- Total versus circulating supply — planned, not published
- Top-N sample truncation — planned, not published
- Vault and exchange labels — planned, not published
- Liquidity pool ownership — planned, not published
- Supply changes and mint/burn — planned, not published
- Transfer-tax token accounting — planned, not published
- Decimals and raw-unit precision — planned, not published

### Funding and graphs

- Wallet funding provenance — existing English research + localized guides
- First-seen versus first-ever funding — planned, not published
- Direct versus inferred relationships — planned, not published
- UTXO value allocation assumptions — planned, not published
- EVM native versus token transfers — planned, not published
- Exchange funding and shared infrastructure — planned, not published
- Graph traversal depth and coverage — planned, not published
- Temporal funding paths — planned, not published

### Contracts and roles

- Developer and contract role history — existing English research + localized guides
- ERC-20 allowance versus ownership — planned, not published
- Proxy implementation history — planned, not published
- CREATE2 address derivation — planned, not published
- Contract deployment factories — planned, not published
- Role changes and event limitations — planned, not published
- Multisig authority versus participants — planned, not published
- Ownership renunciation and other permissions — planned, not published

### Cross-chain and network coverage

- Cross-chain message evidence — existing English research + localized guides
- Bridge message versus redemption — planned, not published
- Wrapped assets and native assets — planned, not published
- XRP Ledger trust lines — planned, not published
- Stellar issuer and trustline evidence — planned, not published
- Cosmos IBC packet lifecycle — planned, not published
- TON jetton wallet distinction — planned, not published
- Sui and Aptos object/account evidence — planned, not published

### Research quality

- Missing versus negative evidence — planned, not published
- Reproducible data collection and source parity — planned, not published

## Release requirements

Each new original research topic needs a distinct question, actual source verification, reproducible data or clearly labeled synthetic fixture, calculation or procedure, limitations and evidence-type classification. Any empirical claim needs a documented observation window and source retrieval; one provider response does not prove independent validation. Do not fabricate case histories, accuracy, recommendations or risk conclusions. Translate complete content with numeric and terminology parity, verify links, review language quality, then publish real routes. Keep placeholder topics out of sitemap, navigation and llms.txt. Measure Search Console impressions/clicks by locale path and consented referral traffic separately; do not infer AI answer visibility from search retrieval.

References: https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites ; https://developers.google.com/search/docs/specialty/international/localized-versions ; https://developers.google.com/search/docs/fundamentals/using-gen-ai-content ; https://developers.google.com/search/docs/essentials/spam-policies .

This batch extends existing PR #201 to avoid a competing release while Vercel has reported build-rate-limit. All CI and preview checks must pass on the final head before merging. No changes to production flags, payment, submitted plugin, databases or public MCP definitions.
