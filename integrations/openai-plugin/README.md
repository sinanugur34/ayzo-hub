# AYZO ChatGPT / Codex plugin candidate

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
