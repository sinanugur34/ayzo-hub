// Run: node scripts/check-ai-discovery.mjs
// No credentials, analysis requests, private URLs or paid APIs.
// This checks HTTP discoverability from the runner, not verified bot IPs or ranking.
const endpoints = [
  ["https://ayzo.io/robots.txt", "text/plain", /Sitemap:\s*https:\/\/ayzo\.io\/sitemap\.xml/i],
  ["https://ayzo.io/sitemap.xml", "xml", /<loc>https:\/\/ayzo\.io\//],
  ["https://ayzo.io/llms.txt", "text/plain", /AYZO/],
  ["https://ayzo.io/.well-known/ai-catalog.json", "json", /mcp-server-card/],
  ["https://ayzo.io/mcp-server-card.json", "json", /https:\/\/ayzo\.io\/api\/mcp/],
  ["https://app.ayzo.io/robots.txt", "text/plain", /Sitemap:\s*https:\/\/app\.ayzo\.io\/sitemap\.xml/i],
  ["https://app.ayzo.io/sitemap.xml", "xml", /<loc>https:\/\/app\.ayzo\.io\/product-reference<\/loc>/],
  ["https://app.ayzo.io/product-reference", "text/html", /rel="canonical" href="https:\/\/app\.ayzo\.io\/product-reference"/],
  ["https://app.ayzo.io/api/public/plans", "json", /"liveNetworkCount"/],
  ["https://app.ayzo.io/product-reference/tr", "text/html", /rel="canonical" href="https:\/\/app\.ayzo\.io\/product-reference\/tr"/],
  ["https://app.ayzo.io/product-reference/es", "text/html", /rel="canonical" href="https:\/\/app\.ayzo\.io\/product-reference\/es"/],
  ["https://app.ayzo.io/coverage-evidence", "text/html", /"@type":"Dataset"/],
  ["https://app.ayzo.io/api/public/coverage", "json", /"liveNetworkCount"/],
  ["https://ayzo.io/solana-bundle-checker/", "text/html", /Solana Bundle Checker/i],
  ["https://ayzo.io/wallet-funding-source-checker/", "text/html", /Wallet Funding Source Checker/i],
  ["https://ayzo.io/token-holder-concentration-checker/", "text/html", /Holder Concentration/i],
];

const rows = [];
for (const [url, type, pattern] of endpoints) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "AYZO-Discovery-Healthcheck/1.0" },
    });
    const body = await response.text();
    const contentType = response.headers.get("content-type") ?? "";
    const sameOrigin = new URL(response.url).origin === new URL(url).origin;
    const noindex = /noindex/i.test(response.headers.get("x-robots-tag") ?? "") ||
      /<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*noindex/i.test(body);
    // API metadata and robots/sitemaps need not be indexable as search results.
    const indexable = type !== "text/html" || !noindex;
    const pass = response.status === 200 && sameOrigin && contentType.includes(type) &&
      pattern.test(body) && indexable;
    rows.push({ url, status: response.status, contentType, sameOrigin, indexable, pass });
  } catch (error) {
    rows.push({ url, pass: false, error: error instanceof Error ? error.message : "fetch failed" });
  }
}
console.log(JSON.stringify({ checkedAt: new Date().toISOString(), scope: "anonymous HTTP from this runner; not a crawler identity or AI citation test", passed: rows.filter(row => row.pass).length, total: rows.length, rows }, null, 2));
if (rows.some(row => !row.pass)) process.exitCode = 1;
