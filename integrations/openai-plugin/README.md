# AYZO plugin source and submission record

## Submitted 1.0.0 (2026-12-29)

The owner submitted AYZO 1.0.0 in the OpenAI portal; the observed status at submission was In review, not published. Domain ownership and tool discovery were confirmed in the portal. Both public metadata tools returned results in a connected ChatGPT conversation. Five positive and three negative conversational scenarios were exercised; negative scenarios are not a server-side penetration test. The supplied video summarizes actual test results and is not a live screen recording. The portal reported no metadata/skill findings before submission, with non-blocking MCP review findings. The current review status must be checked in the portal.

The original submitted ZIP is ayzo-public-v1.0.0-privacy.zip. SHA-256:
`1406786a91a2181360343a7de3b050f6a06e2b4339a81211809eb5833add9905`.

The three text files under submitted-1.0.0/ayzo-public reproduce the ZIP entries byte for byte (Git blob SHAs verified):
- .codex-plugin/plugin.json: 62490daaad4e981e34ce3275ef313ea0572b2390
- .mcp.json: 8b27adedb3be02f7487f561b302e862d7856de01
- skills/ayzo-public-research/SKILL.md: 2805676a08b9fbae28cb04b6a888641a0be12a49

The approved icon is missing from this Git snapshot. Retrieve assets/ayzo-logo.png from the owner's original submitted ZIP, not a substitute image. Its SHA-256 must be a51c1035293a3baa1a7d3203d80fb1a6182a124e40e115493fe3a56ff5f3c6be (Git blob 3293d85ec5a714e93765b5baf8708a960f81199e). Do not package this partial snapshot for upload or overwrite the application under review. Portal-only translations, review video URL and identity settings are not part of this snapshot.

The earlier root plugin.json/mcp.json and AYZO Plugin Draft Package workflow are historical prototypes and are NOT the submitted Codex package. Do not upload their artifact to the current submission.

Official submission instructions: https://developers.openai.com/plugins/deploy/submission

## Historical draft notes (2026-12-28; superseded for portal submission)

This directory is an upload draft, not a published or approved plugin.

From this directory, package the two JSON files and the bounded public research skill at ZIP root:
`zip -X ayzo-public.zip plugin.json mcp.json skills/ayzo-public-research/SKILL.md`
Before submitting, add the approved square AYZO icon in the dashboard or include it in the manifest and ZIP. Do not upload tokens, keys, private account material or unrelated repository files.

Official workflow: https://developers.openai.com/plugins/deploy/submission
Testing: https://developers.openai.com/plugins/deploy/connect-chatgpt
Review: https://developers.openai.com/plugins/deploy/app-review

## Remaining gates
1. Owner with the appropriate developer identity and permissions uploads the ZIP as a draft in the OpenAI dashboard.
2. Verify ownership of the MCP domain by serving the exact dashboard-issued token as plain text at https://ayzo.io/.well-known/openai-apps-challenge if that is the challenge origin shown by the portal. Do not substitute an MCP Registry domain proof or overwrite existing DNS records.
3. Connect the MCP server and run the host tool scan. Modern stateless MCP was tested in run 52296363049; actual host compatibility is not established. If the host requests an older protocol, fix and validate the Marketing server in its canonical source before submitting.
4. Execute five positive and three negative review cases in the actual host. The included prompts are expected behavior, not observed outcomes. Private research, live analysis, payments and transactions are outside the public metadata plugin.
5. Supply an approved icon and a real reviewer-accessible video walkthrough. Verify category, identity, policy URLs, countries, disclosure and listing copy. No country restrictions have been selected in the draft.
6. Submit only after passing host tests and owner review; publish only after approval. Verify the public listing independently.

The plugin uses no sign-in for these two public tools. No user research subjects, paid API calls or private account data are needed.

## Submission readiness checks (2026-12-28)
The official submission errors documentation currently specifies a valid skill (or approved local MCP server) for public submission ZIPs. Include the bounded public research skill in the draft; it is not an OpenAI review result. The production domain is external to Vercel, with ns1.dns-parking.com and ns2.dns-parking.com nameservers; DNS configuration is not reported misconfigured. Do not migrate nameservers or overwrite DNS for this submission. OpenAI requires a hosted HTTP challenge, separate from the MCP Registry's DNS or HTTP proof. Marketing source is not Git-linked; arrange a controlled Marketing source deployment for a challenge after obtaining the exact portal value. Do not create placeholder proof tokens.
The initial ZIP can omit icons, but an approved square primary icon must be supplied before submission. Codex package validation requires logo and composerIcon. Do not claim that this draft is ready for public review until actual platform validation succeeds.
