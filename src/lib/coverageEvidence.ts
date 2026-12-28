import { NETWORKS } from "./networks/registry";
import type { NetworkCapability } from "./networks/types";

export const CAPABILITY_NAMES: Record<NetworkCapability, string> = {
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

export function buildCoverageEvidence() {
  const networks = Object.values(NETWORKS)
    .filter(network => network.status === "live")
    .map(({ id, name, family, capabilities }) => ({ id, name, family, capabilities: [...new Set<NetworkCapability>(capabilities)] }));
  const capabilities = (Object.keys(CAPABILITY_NAMES) as NetworkCapability[]).map(id => {
    const networkIds = networks.filter(network => network.capabilities.includes(id)).map(network => network.id);
    return { id, label: CAPABILITY_NAMES[id], networkCount: networkIds.length, networkIds };
  });
  return {
    schemaVersion: 1,
    source: "https://app.ayzo.io/api/public/plans",
    scope: "Declared live-network capabilities in AYZO product registry; not measured blockchain activity, provider uptime, plan entitlement, or analysis accuracy.",
    liveNetworkCount: networks.length,
    networks,
    capabilities,
  };
}
