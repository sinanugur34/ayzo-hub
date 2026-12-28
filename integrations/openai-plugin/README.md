# AYZO ChatGPT / Codex plugin candidate

This directory is an upload draft, not a published or approved plugin.

From this directory, package the two JSON files at ZIP root:
`zip -X ayzo-public.zip plugin.json mcp.json`
Before submitting, add the approved square AYZO icon in the dashboard or include it in the manifest and ZIP. Do not upload tokens, keys, private account material or unrelated repository files.

Official workflow: https://developers.openai.com/plugins/deploy/submission
Testing: https://developers.openai.com/plugins/deploy/connect-chatgpt
Review: https://developers.openai.com/plugins/deploy/app-review

## Remaining gates
1. Owner with the appropriate developer identity and permissions uploads the ZIP as a draft in the OpenAI dashboard.
2. Verify ownership of the MCP domain using the exact dashboard-issued challenge. Do not substitute an MCP Registry domain proof or overwrite existing DNS records.
3. Connect the MCP server and run the host tool scan. Modern stateless MCP was tested in run 52296363049; actual host compatibility is not established. If the host requests an older protocol, fix and validate the Marketing server in its canonical source before submitting.
4. Execute five positive and three negative review cases in the actual host. The included prompts are expected behavior, not observed outcomes. Private research, live analysis, payments and transactions are outside the public metadata plugin.
5. Supply an approved icon and a real reviewer-accessible video walkthrough. Verify category, identity, policy URLs, countries, disclosure and listing copy. No country restrictions have been selected in the draft.
6. Submit only after passing host tests and owner review; publish only after approval. Verify the public listing independently.

The plugin uses no sign-in for these two public tools. No user research subjects, paid API calls or private account data are needed.
