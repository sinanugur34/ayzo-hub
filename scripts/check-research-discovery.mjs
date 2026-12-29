import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const origin = "https://app.ayzo.io";
const slugs = ["bitcoin-block-170","solana-bundle-evidence","holder-concentration-evidence","funding-provenance","developer-history-evidence","cross-chain-evidence"];
const researchPaths = [...slugs.map(slug => "/research/" + slug), "/research", "/research/tr", "/research/es"];
const fixtures = ["bitcoin-block-170","solana-bundle-evidence","holder-concentration-evidence","funding-provenance","role-and-bridge-evidence"];

async function get(url, type) {
  const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000), headers: { Accept: type } });
  assert.equal(r.status, 200, url + " status");
  assert.ok((r.headers.get("content-type") ?? "").includes(type), url + " media type");
  const body = await r.text();
  if (type === "text/html") {
    assert.ok(!/noindex/i.test(r.headers.get("x-robots-tag") ?? ""), url + " robots header");
    assert.ok(!/<meta\b[^>]*name=["'](?:robots|googlebot)["'][^>]*content=["'][^"']*noindex/i.test(body), url + " noindex metadata");
    assert.ok(body.includes('rel="canonical" href="' + url + '"'), url + " canonical");
  }
  return body;
}

const [sitemap, hubReference, marketingReference] = await Promise.all([
  get(origin + "/sitemap.xml", "xml"),
  get(origin + "/llms.txt", "text/plain"),
  get("https://ayzo.io/llms.txt", "text/plain"),
]);
assert.equal(hubReference, marketingReference, "llms mirrors differ");
for (const path of researchPaths) {
  assert.ok(sitemap.includes("<loc>" + origin + path + "</loc>"), path + " sitemap missing");
  assert.ok(hubReference.includes("(" + origin + path + ")"), path + " llms missing");
}
const checks = [
  ...researchPaths.map(path => async () => {
    const body = await get(origin + path, "text/html");
    if (path === "/research" || path === "/research/tr" || path === "/research/es") {
      for (const slug of slugs) assert.ok(body.includes('href="/research/' + slug + '"'), path + " missing article " + slug);
      for (const locale of ["en","tr","es"]) assert.ok(body.includes('hreflang="' + locale + '"') || body.includes('hrefLang="' + locale + '"'), path + " missing language " + locale);
    }
    console.log("PASS " + path);
  }),
  ...fixtures.map(slug => async () => {
    const path = "/api/public/research/" + slug;
    const body = JSON.parse(await get(origin + path, "application/json"));
    const fixture = JSON.parse(readFileSync(new URL("../src/lib/research/" + slug + ".json", import.meta.url), "utf8"));
    assert.deepEqual(body, fixture, path + " fixture mismatch");
    assert.ok(hubReference.includes("(" + origin + path + ")"), path + " llms missing");
    console.log("PASS " + path);
  }),
];
for (let i = 0; i < checks.length; i += 4) await Promise.all(checks.slice(i,i+4).map(check => check()));
console.log(JSON.stringify({ researchPages: researchPaths.length, jsonFixtures: fixtures.length, sharedReferenceParity: true, sitemapParity: true, scope: "Public discovery and fixture parity only; not indexing, actual AI citations or detection accuracy.", pass: true }));
