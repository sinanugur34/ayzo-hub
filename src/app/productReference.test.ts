import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import sitemap from "./sitemap";

test("Hub discovery sitemap lists only the public analysis entry and reference", () => {
  assert.deepEqual(sitemap().map(entry => entry.url), [
    "https://app.ayzo.io/",
    "https://app.ayzo.io/product-reference",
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
  assert.ok(page.includes('alternates: { canonical }'));
  assert.ok(page.includes('https://app.ayzo.io/api/public/plans'));
  assert.ok(page.includes("do not prove shared ownership or identity"));
  assert.ok(!page.includes("process.env"));
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.ok(layout.includes('href="/product-reference"'));
});
