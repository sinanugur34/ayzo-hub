import assert from "node:assert/strict";
import { test } from "node:test";
import { observeRuntimeControls } from "../intelligence/evm/runtimeControls";
import { normalizeBridgeRequest, parseWormholeTrace, lookupWormholeTrace } from "./wormholeTrace";
import { screenOfacAddress } from "./ofacScreening";
test("exact runtime patterns only; zero opcode is code", () => {
  const target = "ab".repeat(20);
  assert.equal(observeRuntimeControls("0x00").pattern,"other-runtime");
  assert.equal(observeRuntimeControls("0x").pattern,"no-code");
  assert.equal(observeRuntimeControls("0x0").pattern,"unavailable");
  assert.equal(observeRuntimeControls("0xef0100"+target).target,"0x"+target);
  const code = "0x363d3d373d3d3d363d73"+target+"5af43d82803e903d91602b57fd5bf3";
  assert.equal(observeRuntimeControls(code).pattern,"erc1167-exact");
  assert.equal(observeRuntimeControls(code+"00").pattern,"other-runtime");
});
test("bridge trace matches exact source and destination, not generic transaction similarity", async () => {
  const tx = "0x"+"12".repeat(32), dest = "0x"+"34".repeat(32);
  const input = normalizeBridgeRequest("ethereum",tx);
  assert.ok(input);
  const op = { id:"2/abc/1", emitterChain:2, sourceChain:{chainId:2,transaction:{txHash:tx}},
    targetChain:{chainId:30,transaction:{txHash:dest}},content:{standarizedProperties:{fromChain:2,toChain:30,amount:"123"}}};
  assert.equal(parseWormholeTrace(input,{operations:[op,op]}).observations.length,1);
  assert.equal(parseWormholeTrace(input,{operations:[{...op,emitterChain:4}]}).observations.length,0);
  assert.equal(parseWormholeTrace(input,{operations:[{...op,targetChain:{chainId:4,transaction:{txHash:dest}}}]}).observations.length,0);
  assert.equal(parseWormholeTrace(input,{}).coverage,"unavailable");
  const mock: typeof fetch = async url => { assert.equal(new URL(String(url)).hostname,"api.wormholescan.io"); return Response.json({operations:[op]}); };
  assert.equal((await lookupWormholeTrace(input,mock)).observations[0]?.destinationTransaction,dest);
});
test("OFAC exact list match is currency scoped; stale data fails closed", () => {
  const now = 1_800_000_000_000, address = "0x"+"ab".repeat(20);
  const dataset = {version:1,source:"ofac-sdn-legacy-xml",sourceSha256:"12".repeat(32),retrievedAt:new Date(now-1000).toISOString(),
    records:[{network:"ethereum",currency:"ETH",address,uid:"123"}]};
  assert.equal(screenOfacAddress("ethereum",address,dataset,now).status,"exact-match");
  assert.equal(screenOfacAddress("ethereum","0x"+"cd".repeat(20),dataset,now).status,"no-exact-match-in-snapshot");
  assert.equal(screenOfacAddress("base",address,dataset,now).status,"unavailable");
  assert.equal(screenOfacAddress("ethereum",address,dataset,now+86400000).status,"unavailable");
});