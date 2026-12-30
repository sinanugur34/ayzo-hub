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


## Stage 2: exploratory aggregate comparison

Added `scripts/research/ar041-analyze.mjs` on the research branch. It accepts a local manifest, checks duplicate addresses and disjoint training/holdout membership, recomputes features from SHA-256 checked raw pages, validates pagination and coverage, and refuses to score missing or incomplete records. Example manifest shape (empty cohort intentionally, no fabricated data):

```json
{
  "schemaVersion": 1,
  "kind": "ar041-preregistered-cohort",
  "network": "bitcoin-mainnet",
  "seed": "replace-with-registered-seed",
  "protocolReference": "replace-with-frozen-protocol-commit",
  "windows": [[0, 1], [1, 2]],
  "entries": []
}
```

The heights above illustrate the schema only, not an observation period. Each entry requires a unique id, public Bitcoin address, predetermined split (train or holdout), matching stratum, and local relative capture path or null. Freeze actual observation boundaries, population and matching strata before data acquisition, and retain unsuccessful members in the manifest. Hashing the manifest does not prove when it was registered.

```sh
node scripts/research/ar041-analyze.mjs --self-test
node scripts/research/ar041-analyze.mjs /tmp/ar041-cohort.json /tmp/ar041-report.json
```

The comparison uses log-transformed descriptive features, standardizes them using only training-window observations, and compares same-address temporal distances with swapped-address controls paired within predefined strata. It requires at least 20 eligible training and 20 eligible holdout addresses, at least 10 matched pairs and three nonconstant features. These are engineering gates, not a statistical power calculation. A conditional randomization comparison with 9,999 seeded draws is exploratory: transaction and network dependencies can invalidate exchangeability; no confirmatory significance, personhood, control attribution or detection accuracy is claimed. Bootstrap confidence intervals and a representative sampling frame remain unimplemented. The report includes aggregate counts, exclusions and distances only, not addresses or raw transactions.

Six pure analysis checks passed in the authoring environment using a deterministic substitute for the Node hash function. Six additional replay and rejection checks were authored but not executed in the complete Node CLI. The CLI uses SHA-256 for ranking and integrity. Full execution could not be performed: container DNS access to GitHub and Blockstream failed, and public JSON endpoint retrieval through browsing also failed. No fresh empirical observations were obtained. No production deployment.

### Prior art and technical sources (initial screening, not exhaustive)

- Tironsakkul et al., *Context matters: Methods for Bitcoin tracking*, 2022, https://doi.org/10.1016/j.fsidi.2022.301475 — existing address profiling work means behavioral feature analysis is not a new field. AYZO's proposed narrow contribution is a reproducible, explicitly scoped temporal comparison, pending actual results and independent review.
- *Unmixing the mix: Patterns and challenges in Bitcoin mixer investigations*, https://www.sciencedirect.com/science/article/pii/S2666281725000150 — collaborative spending and behavioral heuristics complicate control attribution.
- Esplora HTTP API, https://github.com/Blockstream/esplora/blob/master/API.md — documented address history pagination and transaction fields; provider agreement is distinct from independent validation.

Initial source screening is based on accessible bibliographic information, abstracts and documentation. It is not a completed systematic review.
