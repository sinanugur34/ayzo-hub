# AYZO AI visibility measurement

This is a baseline protocol, not evidence of rankings or integrations.

## Technical discovery
Run `node scripts/check-ai-discovery.mjs` from a network-enabled Node 22+ runner.
It performs 16 anonymous GETs to fixed public endpoints, checks response status, media type, origin and content markers, and exits nonzero on failure.
It never sends addresses, cookies, API keys or analysis requests. It is not a verified crawler-IP test. A failed network request is an observation from that runner, not proof of universal blocking.

## Answer benchmark
Use prompts.en.json unchanged in fresh independent conversations. Begin with ChatGPT Search, Gemini with web grounding, Claude with web search, Perplexity, Copilot and Grok where available; record unsupported modes as not tested. Extend with DeepSeek, Meta AI and others only when available. Run manually or through documented provider APIs under an approved budget; consumer and API results are separate. Repeat each prompt three times on different fresh sessions; preserve the exact platform/model, mode, language, date and location setting. Do not include AYZO in unbranded prompts, prime the model, or count search snippets as assistant answers.

Record one row per completed answer: prompt_id, platform, model, mode, timestamp_utc, repeat, status, mentioned, cited_ayzo, recommended, claims_correct, competitor_names, citation_urls, evidence_reference. Retain only public product evidence; exclude personal details, account information and research subjects. Failed, unavailable and skipped runs must not enter the completed-answer denominator. Mark ambiguous claims unknown rather than forcing a pass.

Report unbranded results separately from brand controls. Mention, citation and recommendation rates use completed eligible answers as denominator; cite exact sample size per platform. A citation must be an actual answer source link to ayzo.io or app.ayzo.io, not just a text mention. Accuracy checks apply only to verifiable AYZO claims; validate against the live public catalog and current official methodology. Report unknown separately. Never claim that no mention proves no indexing. Direct retrieval and search results are diagnostics, not recommendation rates.

## Sources of truth
- https://app.ayzo.io/product-reference
- https://app.ayzo.io/api/public/plans
- https://ayzo.io/methodology/
- https://ayzo.io/coverage/
- https://ayzo.io/mcp-server-card.json

Compare weekly only under consistent conditions. GA4 referrals and search-console impressions are separate measures, not assistant answer share. No paid API, cron, external account or training-policy change is included in this package.

## Scoring
Copy observations.example.json to a local observations file outside version control. Enter independently verified observations using the fields above. Use one file per measurement wave and language/location; do not combine waves or different settings. The scorer separates platform, model, mode and branded status and rejects duplicate prompt/repeat combinations, ungrounded citation flags and completed answers without evidence references. Run:

`node scripts/summarize-ai-visibility.mjs /path/to/observations.json`

Run the synthetic-only scoring tests with `node --test scripts/summarize-ai-visibility.test.mjs`. No actual provider answers are stored in the example. An empty sample is not a zero visibility rate. Do not commit private transcripts or account identifiers.
