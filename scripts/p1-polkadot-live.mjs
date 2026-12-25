import assert from "node:assert/strict";
const address = "14RYaXRSqb9rPqMaAVp1UZW2czQ6dMNGMbvukwfifi6m8ZgZ";
const candidates = ["https://polkadot-relay-rest-api.parity.io/v1","https://polkadot.api.onfinality.io/rest/public"];
let passed=0;
for(const base of candidates){
  try {
    const r=await fetch(base+"/accounts/"+address+"/balance-info",{signal:AbortSignal.timeout(12000),redirect:"error",headers:{Accept:"application/json"}});
    if(!r.ok){console.log("POLKADOT_ACCOUNT_CHECK "+JSON.stringify({base,status:r.status}));continue;}
    const x=await r.json();
    assert.equal(x.tokenSymbol,"DOT");
    assert.ok(/^\d+$/.test(String(x.free)));
    assert.ok(/^\d+$/.test(String(x.reserved)));
    assert.ok(/^\d+$/.test(String(x.nonce)));
    assert.ok(/^\d+$/.test(String(x.at?.height))&&Number(x.at.height)>0);
    assert.match(String(x.at?.hash),/^0x[0-9a-f]{64}$/i);
    passed++;
    console.log("POLKADOT_ACCOUNT_CHECK "+JSON.stringify({base,status:"PASS",scope:"public relay-chain account schema; no private credentials or indexed history"}));
  }catch{console.log("POLKADOT_ACCOUNT_CHECK "+JSON.stringify({base,status:"unavailable-or-schema-mismatch"}));}
}
console.log("POLKADOT_ACCOUNT_SUMMARY "+passed+"/"+candidates.length);
assert.ok(passed>0,"No compatible replacement account endpoint verified");
