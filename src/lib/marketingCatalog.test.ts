import assert from "node:assert/strict";
import test from "node:test";
import { buildMarketingCatalogMarkdown } from "./marketingCatalog";
import { GET } from "../app/api/public/plans/route";

test("marketing coverage contains every public live network exactly once", async () => {
  const body = await (await GET()).json();
  const markdown = buildMarketingCatalogMarkdown();
  assert.match(markdown, /## 30 live networks/);
  const coverage = markdown.split("## Access and pricing")[0];
  const rows = coverage.split("\n").filter(line => line.startsWith("| ")).slice(2);
  assert.equal(rows.length, body.liveNetworkCount);
  for (const network of body.liveNetworks as { name: string; family: string }[]) {
    assert.equal(rows.filter(row => row.startsWith(`| ${network.name} | ${network.family} | `)).length, 1);
  }
  assert.ok(!rows.some(row => row.startsWith("| NEAR |")));
  assert.match(markdown, /not a live provider-health or evidence-completeness guarantee/);
});

test("marketing copy separates guest and Free, preserves pricing and marks roadmap", () => {
  const markdown = buildMarketingCatalogMarkdown();
  assert.ok(markdown.includes("Guest (no account): 1 analysis per rolling 24 hours."));
  assert.ok(markdown.includes("| AYZO Free | 3 | 2 | $0.00 | Not applicable |"));
  assert.ok(markdown.includes("| AYZO Pro | 25 | No extra limit | $19.00 | $193.80 |"));
  assert.ok(markdown.includes("| AYZO Advanced | 90 | No extra limit | $69.00 | $662.00 |"));
  assert.ok(markdown.includes("| historicalChanges | Not included | Included | Included |"));
  assert.ok(markdown.includes("| mobileApp | Not included | Roadmap | Roadmap |"));
});
