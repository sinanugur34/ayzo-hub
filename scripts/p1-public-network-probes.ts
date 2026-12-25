import assert from "node:assert/strict";
import { NETWORKS } from "../src/lib/networks/registry";
import { ALCHEMY_EVM_NETWORKS } from "../src/lib/intelligence/evm/providers/alchemyNetworks";

// Independent public endpoints, NOT production AYZO credentials or paid-provider SLA.
// One bounded read-only request per network, no retry, no private addresses.
type Probe = { network: string; url: string; body?: unknown; check: (x: any) => boolean; text?: boolean };
const evmSlugs = {ethereum:"eth",base:"base",bnb:"bnb",arbitrum:"arb",polygon:"matic",optimism:"op",avalanche:"avax/c",linea:"linea",scroll:"scroll",mantle:"mantle",sonic:"sonic",monad:""} as const;
const rpc = (method: string, params: unknown[] = []) => ({ jsonrpc:"2.0",id:1,method,params });
const probes: Probe[] = Object.entries(ALCHEMY_EVM_NETWORKS).map(([network, config]) => ({
  network, url: network === "monad" ? "https://rpc.monad.xyz" : "https://public.1rpc.io/" + evmSlugs[network as keyof typeof evmSlugs],
  body:rpc("eth_chainId"),check:x=>typeof x?.result==="string" && /^0x[0-9a-f]+$/i.test(x.result) && Number(x.result)===config.chainId
}));
const positive = (x: unknown) => (typeof x==="number" || typeof x==="string" && /^\d+$/.test(x)) && Number(x)>0;
probes.push(
  {network:"solana",url:"https://api.mainnet.solana.com",body:rpc("getHealth"),check:x=>x?.result==="ok"},
  {network:"bitcoin",url:"https://mempool.space/api/blocks/tip/height",text:true,check:positive},
  {network:"dogecoin",url:"https://api.blockcypher.com/v1/doge/main",check:x=>x?.name==="DOGE.main" && positive(x.height)},
  {network:"litecoin",url:"https://api.blockcypher.com/v1/ltc/main",check:x=>x?.name==="LTC.main" && positive(x.height)},
  {network:"tron",url:"https://api.trongrid.io/wallet/getnowblock",body:{},check:x=>positive(x?.block_header?.raw_data?.number)},
  {network:"xrp",url:"https://xrplcluster.com",body:{method:"server_info",params:[{}]},check:x=>x?.result?.status==="success" && positive(x.result.info?.validated_ledger?.seq)},
  {network:"sui",url:"https://graphql.mainnet.sui.io/graphql",body:{query:"query { chainIdentifier }"},check:x=>typeof x?.data?.chainIdentifier==="string" && x.data.chainIdentifier.length>0 && !x.errors},
  {network:"ton",url:"https://toncenter.com/api/v3/masterchainInfo",check:x=>positive(x?.last?.seqno)},
  {network:"hyperliquid",url:"https://rpc.hyperliquid.xyz/evm",body:rpc("eth_chainId"),check:x=>x?.result==="0x3e7"},
  {network:"stellar",url:"https://horizon.stellar.org",check:x=>x?.network_passphrase==="Public Global Stellar Network ; September 2015" && positive(x?.history_latest_ledger)},
  {network:"cardano",url:"https://api.koios.rest/api/v1/tip",check:x=>Array.isArray(x) && positive(x[0]?.block_no)},
  {network:"aptos",url:"https://api.mainnet.aptoslabs.com/v1",check:x=>x?.chain_id===1 && positive(x?.ledger_version)},
  {network:"zcash",url:"https://api.blockchair.com/zcash/stats",check:x=>positive(x?.data?.blocks)},
  {network:"algorand",url:"https://mainnet-idx.algonode.xyz/health",check:x=>positive(x?.round) && x?.["db-available"]===true},
  {network:"polkadot",url:"https://polkadot-public-sidecar.parity-chains.parity.io/blocks/head",check:x=>positive(x?.number) && typeof x?.hash==="string"},
  {network:"cosmos",url:"https://rest.cosmos.directory/cosmoshub/cosmos/base/tendermint/v1beta1/node_info",check:x=>x?.default_node_info?.network==="cosmoshub-4"},
  {network:"injective",url:"https://sentry.lcd.injective.network/cosmos/base/tendermint/v1beta1/node_info",check:x=>x?.default_node_info?.network==="injective-1"},
  {network:"hedera",url:"https://mainnet-public.mirrornode.hedera.com/api/v1/blocks?limit=1",check:x=>Array.isArray(x?.blocks) && positive(x.blocks[0]?.number)}
);
assert.deepEqual([...probes.map(p=>p.network)].sort(),Object.values(NETWORKS).filter(n=>n.status==="live").map(n=>n.id).sort());
async function main(){
  const results = [];
  // Small concurrency and fixed deadlines. Do not print raw responses or secrets.
  for(let i=0;i<probes.length;i+=4){
    const batch=await Promise.all(probes.slice(i,i+4).map(async p=>{
      const start=performance.now();
      let status="unavailable";
      try{
        const r=await fetch(p.url,{method:p.body?"POST":"GET",redirect:"error",signal:AbortSignal.timeout(10000),headers:{Accept:"application/json, text/plain","Content-Type":"application/json"},...(p.body?{body:JSON.stringify(p.body)}:{})});
        if(!r.ok){status="HTTP "+r.status;await r.body?.cancel();}
        else if(r.body){
          const reader=r.body.getReader(),chunks:Uint8Array[]=[];let count=0;
          try{for(;;){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>2*1024*1024)throw Error("cap");chunks.push(value);}
            const data=Buffer.concat(chunks).toString("utf8");status=p.check(p.text?data.trim():JSON.parse(data))?"PASS":"unexpected-response";
          }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
        }
      }catch{status="unavailable";}
      return {network:p.network,status,ms:Math.round(performance.now()-start)};
    }));
    results.push(...batch);for(const row of batch)console.log("P1_PUBLIC_PROBE "+JSON.stringify(row));
  }
  const passed=results.filter(x=>x.status==="PASS").length;
  console.log("P1_PUBLIC_PROBE_SUMMARY "+JSON.stringify({passed,total:results.length,scope:"independent public endpoint reachability; not AYZO engine/provider credentials or cost"}));
  if(passed!==results.length)process.exitCode=1;
}
void main().catch(()=>{process.exitCode=1;});
