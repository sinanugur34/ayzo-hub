import { isRecord } from "../account/validation";
import { readBoundedJson } from "./boundedResponse";

// Wormhole-specific mainnet IDs, not EVM chain IDs. Initial reviewed subset.
export const WORMHOLE_NETWORKS = { solana: 1, ethereum: 2, bnb: 4, polygon: 5, avalanche: 6, arbitrum: 23, optimism: 24, base: 30, linea: 38, monad: 48 } as const;
export function wormholeChain(network: string) {
  return Object.prototype.hasOwnProperty.call(WORMHOLE_NETWORKS, network) ? WORMHOLE_NETWORKS[network as keyof typeof WORMHOLE_NETWORKS] : null;
}
function normalizedTx(chain: number, value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (chain === 1) return /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(value) ? value : null;
  return /^0x[0-9a-fA-F]{64}$/.test(value) ? value.toLowerCase() : null;
}
export function normalizeBridgeRequest(network: unknown, transactionHash: unknown) {
  if (typeof network !== "string") return null;
  const chain = wormholeChain(network);
  const tx = chain === null ? null : normalizedTx(chain, transactionHash);
  return chain !== null && tx ? { network, chain, transactionHash: tx } : null;
}
type Observation = { operationId: string; sourceChainId: number; sourceTransaction: string; destinationChainId: number; destinationTransaction: string | null; status: "destination-reported" | "source-only" };
export function parseWormholeTrace(input: NonNullable<ReturnType<typeof normalizeBridgeRequest>>, data: unknown) {
  const observations: Observation[] = [];
  const seen = new Set<string>();
  const operations = isRecord(data) && Array.isArray(data.operations) ? data.operations : null;
  if (!operations) return { coverage: "unavailable", observations };
  for (const operation of operations.slice(0, 20)) {
    if (!isRecord(operation) || !isRecord(operation.sourceChain) || !isRecord(operation.sourceChain.transaction) ||
        !isRecord(operation.content) || !isRecord(operation.content.standarizedProperties)) continue;
    const source = operation.sourceChain;
    const sourceTransaction = source.transaction as Record<string, unknown>;
    const props = operation.content.standarizedProperties;
    if (source.chainId !== input.chain || operation.emitterChain !== input.chain ||
        normalizedTx(input.chain, sourceTransaction.txHash) !== input.transactionHash ||
        props.fromChain !== input.chain || typeof props.toChain !== "number" || props.toChain === input.chain ||
        !Object.values(WORMHOLE_NETWORKS).some(id => id === props.toChain) ||
        typeof operation.id !== "string" || !/^[A-Za-z0-9_:/.-]{1,180}$/.test(operation.id) || seen.has(operation.id)) continue;
    // Standardized amount must be reported before classifying a transfer candidate.
    // Do not infer token amounts, actual recipients, finality or ownership.
    if (typeof props.amount !== "string" || !/^\d{1,80}(?:\.\d{1,40})?$/.test(props.amount)) continue;
    const target = isRecord(operation.targetChain) ? operation.targetChain : null;
    const destination = target && target.chainId === props.toChain && isRecord(target.transaction)
      ? normalizedTx(props.toChain, target.transaction.txHash) : null;
    if (target && !destination) continue;
    seen.add(operation.id);
    observations.push({ operationId: operation.id, sourceChainId: input.chain, sourceTransaction: input.transactionHash,
      destinationChainId: props.toChain, destinationTransaction: destination, status: destination ? "destination-reported" : "source-only" });
  }
  return { coverage: "partial", observations };
}
export async function lookupWormholeTrace(input: NonNullable<ReturnType<typeof normalizeBridgeRequest>>, fetcher: typeof fetch = fetch) {
  const url = new URL("https://api.wormholescan.io/api/v1/operations");
  url.searchParams.set("txHash", input.transactionHash);
  url.searchParams.set("sourceChain", String(input.chain));
  url.searchParams.set("pageSize", "20");
  try {
    const data = await readBoundedJson(await fetcher(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(12_000), headers: { Accept: "application/json" } }), 512 * 1024);
    return { ...parseWormholeTrace(input, data), provider: "Wormholescan", observedAt: new Date().toISOString(),
      limitation: "Indexer-reported transaction correlation on a bounded Wormhole page only. No independent receipt verification, finality, fund ownership or complete cross-chain tracing. No match is not evidence of absence." };
  } catch { return { coverage: "unavailable", observations: [], provider: "Wormholescan", limitation: "Indexer unavailable; no conclusion." }; }
}
