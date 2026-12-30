import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import sitemap from "./sitemap";
import robots from "./robots";
import { productReferenceLanguages } from "../lib/productReferenceLanguages";

test("Hub discovery sitemap lists only the explicitly allowed public entry, references and research case", () => {
  assert.deepEqual(sitemap().map(entry => entry.url), [
    "https://app.ayzo.io/",
    "https://app.ayzo.io/coverage-evidence",
    "https://app.ayzo.io/research/bitcoin-block-170",
    "https://app.ayzo.io/research/solana-bundle-evidence",
    "https://app.ayzo.io/research/holder-concentration-evidence",
    "https://app.ayzo.io/research/funding-provenance",
    "https://app.ayzo.io/research/developer-history-evidence",
    "https://app.ayzo.io/research/cross-chain-evidence",
    "https://app.ayzo.io/research",
    "https://app.ayzo.io/research/tr",
    "https://app.ayzo.io/research/es",
    ...["pt","zh-hans","ja","ko","ru","ar","hi","id","vi","de","fr","it","th","fa","uk","pl","zh-hant"].map(locale => "https://app.ayzo.io/research/" + locale),
    ...["tr","es"].flatMap(locale => ["bitcoin-block-170","solana-bundle-evidence","holder-concentration-evidence","funding-provenance","developer-history-evidence","cross-chain-evidence"].map(slug => "https://app.ayzo.io/research/" + locale + "/" + slug)),
    ...["bitcoin-change-ambiguity","bitcoin-fee-reconstruction","spl-account-owner","spl-mint-freeze-authority","erc20-allowance-evidence","token-supply-changes"].flatMap(slug => ["en","tr","es"].map(locale => "https://app.ayzo.io/research/methods/" + slug + "/" + locale)),
    ...Object.keys(JSON.parse(readFileSync("src/lib/research/extended-methods.json","utf8"))).map(slug => "https://app.ayzo.io/research/methods/" + slug + "/en"),
    "https://app.ayzo.io/product-reference",
    "https://app.ayzo.io/product-reference/tr",
    "https://app.ayzo.io/product-reference/es",
  ]);
});

test("product reference derives access and coverage from canonical registries", () => {
  const page = readFileSync("src/app/product-reference/page.tsx", "utf8");
  assert.ok(page.includes('network.status === "live"'));
  assert.ok(page.includes("networks.map("));
  assert.ok(page.includes("GUEST_ANALYSIS_POLICY.limit"));
  assert.ok(page.includes("PLANS.free.analysisQuota.count"));
  assert.ok(page.includes("PLANS.free.analysisQuota.perNetworkCount"));
  assert.ok(page.includes("Object.values(PLANS).map("));
  assert.ok(page.includes('alternates: { canonical, languages: productReferenceLanguages }'));
  assert.ok(page.includes('https://app.ayzo.io/api/public/plans'));
  assert.ok(page.includes("do not prove shared ownership or identity"));
  assert.ok(!page.includes("process.env"));
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.ok(layout.includes('href="/product-reference"'));
});

test("Hub robots advertises the canonical sitemap without adding agent-specific rules", () => {
  assert.deepEqual(robots(), {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://app.ayzo.io/sitemap.xml",
  });
});

test("all public references share reciprocal alternates and registry data", () => {
  for (const entry of sitemap().filter(entry => entry.url.includes('/product-reference'))) {
    assert.deepEqual(entry.alternates?.languages, productReferenceLanguages);
  }
  const localized = readFileSync("src/components/LocalizedProductReference.tsx", "utf8");
  assert.ok(localized.includes('network.status === "live"'));
  assert.ok(localized.includes("GUEST_ANALYSIS_POLICY.limit"));
  assert.ok(localized.includes("Object.values(PLANS).map("));
  assert.ok(localized.includes("languages: productReferenceLanguages"));
  assert.ok(localized.includes("lang={locale}"));
  for (const locale of ["tr", "es"]) {
    const route = readFileSync(`src/app/product-reference/${locale}/page.tsx`, "utf8");
    assert.ok(route.includes(`localizedReferenceMetadata("${locale}")`));
    assert.ok(route.includes(`locale="${locale}"`));
  }
});
