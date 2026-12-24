import { NETWORKS } from "./networks/registry";
import type { NetworkCapability } from "./networks/types";
import { PLANS } from "./plans/registry";
import { GUEST_ANALYSIS_POLICY } from "./guestAnalysisPolicy";

const CAPABILITY_LABELS: Record<NetworkCapability, string> = {
  assetVerification: "Asset verification",
  holderIntelligence: "Holder intelligence",
  walletRelationships: "Wallet relationships",
  fundingIntelligence: "Funding intelligence",
  fundingProvenance: "Funding provenance",
  deploymentIntelligence: "Deployment intelligence",
  developerHistory: "Developer history",
  coordinatedWalletBehavior: "Coordination signals",
  walletGraph: "Wallet graph",
  historicalChanges: "Historical changes",
  addressFlows: "Address flows",
};

const usd = (value: number | null): string =>
  value === null ? "Not applicable" : `$${value.toFixed(2)}`;

/**
 * Build-time public copy from the same registries as /api/public/plans.
 * Declared support is never equivalent to complete per-request evidence.
 */
export function buildMarketingCatalogMarkdown(): string {
  const liveNetworks = Object.values(NETWORKS).filter(network => network.status === "live");
  const lines = [
    "# AYZO public product catalog",
    "",
    `## ${liveNetworks.length} live networks`,
    "",
    "Declared capabilities vary by network. Actual evidence depth depends on the subject, provider and request. This is not a live provider-health or evidence-completeness guarantee.",
    "",
    "| Network | Family | Declared capabilities |",
    "| --- | --- | --- |",
    ...liveNetworks.map(network =>
      `| ${network.name} | ${network.family} | ${network.capabilities.map(capability => CAPABILITY_LABELS[capability]).join(", ")} |`
    ),
    "",
    "## Access and pricing",
    "",
    `Guest (no account): ${GUEST_ANALYSIS_POLICY.limit} analysis per rolling 24 hours. Signed-in Free is a separate access tier.`,
    "",
    "| Account plan | Analyses / 24h | Per-network maximum / 24h | Monthly USD | Annual USD |",
    "| --- | --- | --- | --- | --- |",
    ...Object.values(PLANS).map(plan =>
      `| ${plan.name} | ${plan.analysisQuota.count} | ${plan.analysisQuota.perNetworkCount ?? "No extra limit"} | ${usd(plan.monthlyPriceUsd)} | ${usd(plan.annualPriceUsd)} |`
    ),
    "",
    "## Plan feature availability",
    "",
    "Included means the feature is enabled in the plan registry, not that every chain or subject supports it. Paid live-environment acceptance must be validated separately.",
    "",
    "| Feature ID | Free | Pro | Advanced |",
    "| --- | --- | --- | --- |",
  ];
  const plans = [PLANS.free, PLANS.pro, PLANS.advanced];
  const features = [...new Set(plans.flatMap(plan => [
    ...Object.keys(plan.features),
    ...plan.roadmapFeatures,
  ]))].sort();
  for (const feature of features) {
    const cells = plans.map(plan => {
      const live: Readonly<Partial<Record<string, boolean>>> = plan.features;
      const roadmap: readonly string[] = plan.roadmapFeatures;
      return live[feature] === true ? "Included" : roadmap.includes(feature) ? "Roadmap" : "Not included";
    });
    lines.push(`| ${feature} | ${cells.join(" | ")} |`);
  }

  return lines.join("\n") + "\n";
}
