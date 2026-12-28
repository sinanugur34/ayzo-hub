# AYZO Public MCP distribution

The manifest in this directory is a **publication candidate**, not a published listing. It describes the already-live public metadata service, not the paid analysis API.

## Evidence

- Public card: https://ayzo.io/mcp-server-card.json
- Endpoint: https://ayzo.io/api/mcp
- Independent live protocol smoke: https://github.com/sinanugur34/ayzo-hub/actions/runs/52296363049
- Negotiated/advertised protocol: 2026-07-28. Only modern discovery and two read-only metadata tools were exercised. Legacy initialization and specific host clients have not been accepted.
- Product: https://app.ayzo.io/product-reference
- Website: https://ayzo.io/
- Support: https://ayzo.io/contact/
- Privacy: https://ayzo.io/privacy.html
- Terms: https://app.ayzo.io/terms

## Official MCP Registry

Follow https://modelcontextprotocol.org/registry/remote-servers and https://modelcontextprotocol.io/registry/authentication.
Use the official reviewed publisher CLI to validate server.json. Verify the existing listing via the Registry API before publication. The io.ayzo namespace requires control of ayzo.io via the documented DNS or HTTPS proof method; personal GitHub authentication does not authorize that namespace.
Keep the domain verification private key outside Git and CI logs. Do not overwrite DNS records, disable deployment protection, or deploy verification assets without verifying domain control and the exact change.
After owner-controlled authentication, publish the manifest using the official publisher and verify name, version and remote URL by Registry API lookup. Do not claim publication based on this repository or the discovery card alone.

## Host directories

OpenAI: https://developers.openai.com/plugins/deploy/app-review and https://developers.openai.com/plugins/deploy/submission
Claude: https://platform.claude.com/docs/en/agents-and-tools/mcp-connector

Directory acceptance is separate from Registry publication. Confirm the current host protocol version, live tool discovery and calls, review requirements, privacy URLs, tool schemas and metadata before submitting. Prepare reviewer test cases for get_ayzo_overview and list_ayzo_resources, empty arguments, invalid arguments, no access to private research or paid analysis. The product does not currently expose unrestricted wallet analysis via public MCP. Do not claim host compatibility or app approval from the modern protocol smoke alone.

No credentials, DNS changes, external submissions, payments or production runtime changes are included in this candidate.
