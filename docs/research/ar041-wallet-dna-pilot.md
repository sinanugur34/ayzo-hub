# AR041 Wallet DNA / AR003 — acquisition pilot

Tracking: #204. Independent of the 50 synthetic-methodology release in #203. This is an offline research tool, not a public product capability or a completed empirical study.

## Reproducible commands (Node 20+)

```sh
node scripts/research/ar041-wallet-dna.mjs --self-test
node scripts/research/ar041-wallet-dna.mjs parity f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16 /tmp/ar041-parity.json
# Substitute a preregistered public address and integer heights; no user-account data.
node scripts/research/ar041-wallet-dna.mjs collect ADDRESS LO MID HI 20 /tmp/ar041-address.json
```

The collector uses only read-only public Esplora endpoints; 20 pages maximum per address, 15-second timeout per request, no retries, output created exclusively with local restrictive permissions. Stop on any error; do not substitute zeros for missing data. The height intervals are half-open and the upper bound must be at least five heights below the provider tip. This is provider-reported traversal coverage, not independent chain validation. Block heights are not interchangeable with exactly 30 UTC days: map and lock the two planned UTC windows before the cohort analysis. Keep raw data locally, review before sharing, publish aggregate results and limited public evidence only.

## Evidence sanity check (2026-12-30)

The existing repository fixture `src/lib/research/bitcoin-block-170.json` was cross-checked against the public explorer pages below. Bitcoin block 170, transaction f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16: 50 BTC input, 10 BTC and 40 BTC outputs, 0 BTC fee. Arithmetic: 5,000,000,000 − (1,000,000,000 + 4,000,000,000) = 0 satoshis. These are historical explorer observations, not newly retrieved API payloads and not proof of ownership. The public JSON API URLs were inaccessible to the current browsing session. The exact amount/height cross-check is not a Wallet DNA result.

- https://www.blockchain.com/explorer/transactions/btc/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16
- https://mempool.space/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16
- https://bitref.com/tx/f4184fc596403b9d638783cf57adfe4c75c605f6356fbc91338530e9831e9e16
- https://github.com/Blockstream/esplora/blob/master/API.md

## Test and next gates

- Pure normalization and feature self-test functions executed against synthetic fixtures in the authoring environment (six grouped checks passed). The complete Node CLI and actual network calls have not been executed; CI/review required.
- No cohort selected yet. Register sampling seed, population, exact window heights/timestamps, exclusions, provider limits and controls before any observations are scored. The address API only supplies provider history; a deterministic representative sampling frame requires separate acquisition. Minimum 30 non-coinbase observations per window is an eligibility gate, not a claim of sample adequacy.
- Implement cohort sampling, held-out normalization and matched negative controls, bootstrap uncertainty, effect estimates, missingness/sensitivity analysis. Address/script patterns cannot establish personhood or common control. No index or score is public.
- Do not merge this draft or publish routes until the release gates in #204 are satisfied. No database, billing, user data, application routes or production changes.
