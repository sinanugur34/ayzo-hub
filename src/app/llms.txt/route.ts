import { researchLocales, researchIndexPath, researchLocaleNames, researchSlugs } from "@/lib/research/globalLocales";
import { methodEntries, methodSlugs, methodGuide, methodApiPath } from "@/lib/research/methodRegistry";
import { NETWORKS } from "@/lib/networks/registry";
import { PLANS } from "@/lib/plans/registry";
import { GUEST_ANALYSIS_POLICY } from "@/lib/guestAnalysisPolicy";

// Public metadata only. Values come from the same registries as the public catalog.
export function GET() {
  const live = Object.values(NETWORKS).filter(network => network.status === "live");
  const money = (value: number | null) => value === null ? "not listed" : "$" + value.toFixed(2);
  const plans = Object.values(PLANS).map(plan =>
    "- " + plan.name + ": " + money(plan.monthlyPriceUsd) + " monthly; " +
    money(plan.annualPriceUsd) + " annual; configured quota: " +
    plan.analysisQuota.count + " analyses per 24h." +
    (plan.analysisQuota.perNetworkCount === null ? "" : " Per-network limit: " + plan.analysisQuota.perNetworkCount + ".")
  );
  const lines = [
    "# AYZO",
    "",
    "> Evidence-first on-chain intelligence and blockchain research across supported networks.",
    "",
    "AYZO supports wallet, token, contract, transaction, relationship and funding research where evidence is available. Observable relationships do not prove common ownership or identity. Missing evidence does not establish safety. AYZO does not provide investment advice.",
    "",
    "## Product and access",
    "",
    "- [AYZO App](https://app.ayzo.io/): Explore supported on-chain investigations.",
    "- [Plans](https://ayzo.io/plans/): Review plan details.",
    "- [Product reference](https://app.ayzo.io/product-reference): Current network and access declarations.",
    "- [Turkish product reference](https://app.ayzo.io/product-reference/tr)",
    "- [Spanish product reference](https://app.ayzo.io/product-reference/es)",
    "- [Canonical catalog](https://app.ayzo.io/api/public/plans): Machine-readable plan and network registry.",
    "",
    "Declared live networks: " + live.length + ". Evidence depth varies by network and subject.",
    "Networks: " + live.map(network => network.name).join(", ") + ".",
    "Guest access: " + GUEST_ANALYSIS_POLICY.limit + " analysis per rolling 24 hours without an account. Signed-in account plans:",
    ...plans,
    "",
    "## Methodology and research",
    "",
    "- [Methodology](https://ayzo.io/methodology/): Evidence interpretation.",
    "- [Coverage](https://ayzo.io/coverage/): Supported networks and limitations.",
    "- [Data Sources](https://ayzo.io/data-sources/): Public data sources.",
    "- [Coverage evidence](https://app.ayzo.io/coverage-evidence): First-party capability dataset.",
    "- [Coverage JSON](https://app.ayzo.io/api/public/coverage): Declared capabilities, not measured uptime or accuracy.",
    "- [Research Library](https://ayzo.io/research/)",
    "- [Bitcoin block 170 evidence case](https://app.ayzo.io/research/bitcoin-block-170): Historical public transaction calculation, not a live analysis.",
    "- [Case JSON](https://app.ayzo.io/api/public/research/bitcoin-block-170)",
    "- [Solana bundle evidence methodology](https://app.ayzo.io/research/solana-bundle-evidence): Source-grounded interpretation framework and synthetic same-slot examples.",
    "- [Solana methodology examples (JSON)](https://app.ayzo.io/api/public/research/solana-bundle-evidence)",
    "- [Holder concentration evidence](https://app.ayzo.io/research/holder-concentration-evidence): Supply denominators and synthetic account-level examples.",
    "- [Holder concentration examples (JSON)](https://app.ayzo.io/api/public/research/holder-concentration-evidence)",
    "- [Wallet funding provenance](https://app.ayzo.io/research/funding-provenance): Direct transfer versus inferred attribution, synthetic graph example.",
    "- [Funding graph example (JSON)](https://app.ayzo.io/api/public/research/funding-provenance)",
    "- [Evidence research index](https://app.ayzo.io/research): Historical reference and clearly labeled educational methodology cases.",
    ...researchLocales.filter(locale => locale !== "en").map(locale => "- [" + researchLocaleNames[locale] + " research index](https://app.ayzo.io" + researchIndexPath(locale) + "): Localized summaries" + (locale === "tr" || locale === "es" ? " and six localized guides." : "; detailed articles in English.")),
    ...["tr","es"].flatMap(locale => researchSlugs.map(slug => "- [" + researchLocaleNames[locale] + " guide: " + slug + "](https://app.ayzo.io/research/" + locale + "/" + slug + ")")),
    "- [Developer history evidence](https://app.ayzo.io/research/developer-history-evidence): Synthetic deployment and authority observations.",
    "- [Cross-chain evidence](https://app.ayzo.io/research/cross-chain-evidence): Synthetic protocol-message correlation.",
    "- [Role and message examples (JSON)](https://app.ayzo.io/api/public/research/role-and-bridge-evidence)",
    ...methodEntries.map(({slug,locale,path}) => "- [" + methodGuide(slug,locale).title + "](https://app.ayzo.io" + path + "): Synthetic methodology example."),
    ...methodSlugs.map(slug => "- [Synthetic case JSON: " + slug + "](https://app.ayzo.io" + methodApiPath(slug) + ")"),
    "- [XRPL Research](https://ayzo.io/research/xrpl/)",
    "- [Investigation tools](https://ayzo.io/tools/)",
    "",
    "## Developer discovery",
    "",
    "- [Public MCP server card](https://ayzo.io/mcp-server-card.json): Two read-only public metadata tools; no live analysis, private investigations, payments or trades.",
    "- [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.ayzo%2Fayzo-public): io.ayzo/ayzo-public.",
    "- [OpenAPI contract](https://app.ayzo.io/api/public/openapi): Analysis access is subject to authorization and quotas.",
    "",
    "## Company and policies",
    "",
    "- [About](https://ayzo.io/about/)",
    "- [Contact](https://ayzo.io/contact/)",
    "- [Website privacy](https://ayzo.io/privacy.html)",
    "- [Application privacy](https://app.ayzo.io/privacy)",
    "- [Terms](https://app.ayzo.io/terms)",
    "",
    "This reference describes first-party product declarations, not independent performance or safety certification. See the canonical catalog for current values.",
    "",
  ];
  return new Response(lines.join("\n"), { headers: {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
  } });
}
