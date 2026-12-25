import assert from "node:assert/strict";
import { DEFAULT_POLKADOT_SIDECAR_URL, getPolkadotEvidence } from "../src/lib/intelligence/polkadot/provider";
async function main() {
  const result = await getPolkadotEvidence({
    address: "14RYaXRSqb9rPqMaAVp1UZW2czQ6dMNGMbvukwfifi6m8ZgZ",
    analysisPlan: "free",
  }, { fetchImpl: fetch, sidecarUrl: DEFAULT_POLKADOT_SIDECAR_URL, subscanUrl: "https://polkadot.api.subscan.io", subscanApiKey: null, pubfiApiKey: null, timeoutMs: 12000 });
  assert.ok(result.ok, result.ok ? undefined : result.code);
  assert.equal(result.data.account.tokenSymbol, "DOT");
  assert.ok(result.data.account.blockHash);
  assert.equal(result.data.coverage.providerRequestsUsed, 1);
  assert.equal(result.data.coverage.coverage, "partial");
  assert.equal(result.data.coverage.indexedProviderConfigured, false);
  console.log("POLKADOT_PROVIDER_PASS " + JSON.stringify({endpoint:DEFAULT_POLKADOT_SIDECAR_URL,coverage:result.data.coverage.coverage,requests:result.data.coverage.providerRequestsUsed,scope:"actual AYZO provider code with public relay account data; indexed history not tested"}));
}
void main().catch(error=>{console.error(error instanceof Error ? error.message : "provider check failed");process.exitCode=1;});
