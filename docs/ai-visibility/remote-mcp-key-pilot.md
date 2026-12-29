# Advanced manual-key MCP preview pilot

This is a separate, deliberately gated HTTP integration, not a replacement for the public metadata MCP server or a published OAuth V2 service.

## Actual execution path
- `POST /api/mcp/v2-pilot` implements a limited stateless 2026-07-28 message path: server/discover, tools/list, describe_network_capabilities and analyze_address. It rejects browser Origin headers, non-POST, query credentials, unsupported versions, mismatched method/tool headers, unexpected arguments and requests larger than the existing JSON-body limit.
- Requires an existing personal Advanced API key in Authorization only. Metadata calls re-check current entitlement using the existing key authenticator and rate limiter; no analysis quota is consumed. The existing key-authenticator last-used update is retained.
- One explicitly confirmed analysis delegates in-process to the unchanged /api/v1/intelligence POST implementation, preserving its key revocation and entitlement checks, IP/key rate limits, network and address validation, account quota, load guard, provider usage and refund policy. No new account identity can be supplied in tool arguments. The adapter does not pass cookies to the analysis handler, retries nothing and withholds oversized or recognizable key-bearing results.
- Both VERCEL_ENV=preview and AYZO_MCP_V2_KEY_PILOT_ENABLED=1 must be present. Production cannot enable this pilot. No environment flag has been set in this release; the public endpoint remains unadvertised. A protected, verified staging-isolated preview is required before turning it on. Real authenticated calls and host interoperability are not tested by the synthetic dependency-injection tests.

This is a manual-key developer pilot, not OAuth 2.1 authorization conformance. The isolated OAuth grant policy from #198 is unchanged. Public remote OAuth V2 still needs a reviewed resource-bound authorization server, revocation, client registration, consent and actual account-scoped engine integration. Do not advertise the pilot as a public directory integration.

References:
- https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
- https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization
- https://modelcontextprotocol.io/specification/2026-07-28/server/tools

## Closure follow-up (2026-12-29)
- #198 is merged at 1c035cae09e41b5dee4d87b788acfe7cfd012e7c; Vercel production dpl_5VcbPPuF7ZTJBPdHjzADJe5atRsn is READY.
- Original submitted archive and PNG were actually read again from the local mounted file. Archive SHA-256 1406786a91a2181360343a7de3b050f6a06e2b4339a81211809eb5833add9905. All three text-entry Git blob hashes match GitHub; the PNG is 66,510 bytes and hashes to a51c1035293a3baa1a7d3203d80fb1a6182a124e40e115493fe3a56ff5f3c6be (Git blob 3293d85ec5a714e93765b5baf8708a960f81199e). The exact PNG has not been uploaded into the repo. The text-only GitHub contents tool cannot preserve binary bytes.
- Rechecked marketing inventory: 136 source paths plus two generated functions, 138 returned entries. Of 12 representative source reads, three files (package.json, robots.txt and .well-known/ai-catalog.json) were decoded and raw SHA-1 matched the deployment UIDs. Nine reads could not be decoded; specifically confirmed connector truncation on vercel.json, api/mcp.js and package-lock.json. Do not infer corrupt deployment files or claim full source recovery. Use the direct documented read-only Vercel endpoint from a local authorized session with scripts/recover-marketing-source.mjs. The full export, private repository creation and Git link are not established. Official file API: https://vercel.com/docs/rest-api/deployments/get-deployment-file-contents.
- No new provider subscription, production analysis call, database write, OAuth setting, DNS change, review mutation or public directory submission is performed by this patch.
