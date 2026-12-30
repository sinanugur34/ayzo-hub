// AR041 / AR003 — bounded evidence acquisition pilot, not a wallet identity classifier.
// Node 20+. No packages, credentials, writes to chain, or automatic publication.
// Source contract: https://github.com/Blockstream/esplora/blob/master/API.md
import {createHash} from "node:crypto";
import {writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
function invariant(ok,msg){if(!ok)throw new Error(msg);}
export function normalize(tx){
 const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const nat=x=>Number.isSafeInteger(x)&&x>=0;
 invariant(hex(tx.txid)&&tx.status?.confirmed===true&&hex(tx.status.block_hash)&&nat(tx.status.block_height)&&nat(tx.status.block_time),"Unconfirmed or malformed transaction");
 invariant(Array.isArray(tx.vin)&&tx.vin.length>0&&Array.isArray(tx.vout)&&tx.vout.length>0,"Missing inputs or outputs");
 const coinbase=tx.vin.some(v=>v.is_coinbase===true);
 const inputs=tx.vin.map(v=>{
  if(v.is_coinbase===true)return {coinbase:true};
  invariant(hex(v.txid)&&nat(v.vout)&&nat(v.prevout?.value)&&typeof v.prevout?.scriptpubkey==="string","Missing prevout");
  return {txid:v.txid,vout:v.vout,value:v.prevout.value,script:v.prevout.scriptpubkey,address:v.prevout.scriptpubkey_address??null};
 });
 const outputs=tx.vout.map((v,i)=>{invariant(nat(v.value)&&typeof v.scriptpubkey==="string","Malformed output");return {index:i,value:v.value,script:v.scriptpubkey,address:v.scriptpubkey_address??null};});
 invariant(nat(tx.fee),"Missing fee");
 if(!coinbase){
  const a=inputs.reduce((s,v)=>s+BigInt(v.value),0n),b=outputs.reduce((s,v)=>s+BigInt(v.value),0n);
  invariant(a-b===BigInt(tx.fee),"Fee reconstruction mismatch");
 }
 return {txid:tx.txid,blockHash:tx.status.block_hash,height:tx.status.block_height,time:tx.status.block_time,coinbase,fee:tx.fee,inputs,outputs};
}
export function features(rows,address){
 const median=xs=>{if(!xs.length)return null;const a=[...xs].sort((x,y)=>x-y),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;};
 const relevant=rows.filter(t=>!t.coinbase&&[...t.inputs,...t.outputs].some(v=>v.address===address));
 const times=relevant.map(t=>t.time).sort((a,b)=>a-b);
 return {transactions:relevant.length,activeUtcDays:new Set(times.map(t=>Math.floor(t/86400))).size,medianInterarrivalSeconds:median(times.slice(1).map((t,i)=>t-times[i])),medianObservedOutputSats:median(relevant.flatMap(t=>t.outputs.filter(o=>o.address===address).map(o=>o.value))),medianInputCount:median(relevant.map(t=>t.inputs.length)),medianOutputCount:median(relevant.map(t=>t.outputs.length)),otherScriptDiversity:new Set(relevant.flatMap(t=>[...t.inputs,...t.outputs].filter(o=>o.address!==address&&o.script).map(o=>o.script))).size};
}
function selfTest(){
 const h="a".repeat(64),b="b".repeat(64);
 const raw={txid:h,fee:10,status:{confirmed:true,block_hash:b,block_height:100,block_time:86400},vin:[{txid:b,vout:0,prevout:{value:100,scriptpubkey:"aa",scriptpubkey_address:"A"}}],vout:[{value:90,scriptpubkey:"bb",scriptpubkey_address:"B"}]};
 const n=normalize(raw);
 invariant(n.fee===10&&n.inputs[0].value===100&&n.outputs[0].value===90,"Valid fixture");
 for(const invalid of [{...raw,fee:11},{...raw,status:{...raw.status,confirmed:false}},{...raw,vin:[{txid:b,vout:0}]}]){
  let rejected=false;try{normalize(invalid);}catch{rejected=true;}invariant(rejected,"Invalid fixture accepted");
 }
 const f=features([n,{...n,txid:b,time:172800}],"A");
 invariant(f.transactions===2&&f.activeUtcDays===2&&f.medianInterarrivalSeconds===86400&&f.medianObservedOutputSats===null&&f.otherScriptDiversity===1,"Feature fixture");
 invariant(features([],"A").medianInterarrivalSeconds===null,"Empty window");
 return {pass:true,checks:6,kind:"synthetic-self-test"};
}
const hosts=["https://blockstream.info/api","https://mempool.space/api"];
const digest=s=>createHash("sha256").update(s).digest("hex");
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function get(base,path){
 const url=base+path;
 const retrievedAt=new Date().toISOString();
 const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000),headers:{Accept:"application/json","User-Agent":"AYZO-research-pilot/0.1"}});
 invariant(response.ok,"HTTP "+response.status+" "+url);
 const raw=await response.text();
 return {url,retrievedAt,sha256:digest(raw),raw,parsed:JSON.parse(raw)};
}
async function parity(txid){
 invariant(/^[a-f0-9]{64}$/.test(txid),"Expected a lowercase Bitcoin transaction hash");
 const observations=[];
 for(const base of hosts){
  try{const r=await get(base,"/tx/"+txid);const normalized=normalize(r.parsed);invariant(normalized.txid===txid,"Unexpected txid");observations.push({url:r.url,retrievedAt:r.retrievedAt,sha256:r.sha256,raw:r.raw,normalized});}
  catch(e){observations.push({source:base,error:String(e.message??e)});}
  await delay(350);
 }
 const complete=observations.every(o=>o.normalized);
 return {kind:"provider-parity-smoke",txid,observations,agreement:complete?JSON.stringify(observations[0].normalized)===JSON.stringify(observations[1].normalized):null,scope:"Provider field agreement only; not independent node verification."};
}
async function collect(address,lo,mid,hi,maxPages){
 invariant(/^[A-Za-z0-9]{14,90}$/.test(address),"Expected an explicitly selected public Bitcoin address");
 invariant([lo,mid,hi,maxPages].every(Number.isSafeInteger)&&lo>=0&&lo<mid&&mid<hi&&maxPages>=1&&maxPages<=20,"Invalid height windows/page cap");
 const base=hosts[0],pages=[],seen=new Set(),rows=[];
 // Bound windows to already-confirmed heights; tip is a provider observation, not independent finality.
 const tip=await get(base,"/blocks/tip/height");
 invariant(Number.isSafeInteger(tip.parsed)&&tip.parsed>=hi+5,"Upper boundary too close to provider tip or in future");
 let cursor=null,previousHeight=Infinity,complete=false,stopReason="page-cap";
 for(let i=0;i<maxPages;i++){
  try{
   const r=await get(base,"/address/"+encodeURIComponent(address)+"/txs/chain"+(cursor?"/"+cursor:""));
   pages.push({url:r.url,retrievedAt:r.retrievedAt,sha256:r.sha256,raw:r.raw});
   invariant(Array.isArray(r.parsed)&&r.parsed.length<=25,"Unexpected page");
   let crossed=false;
   for(const tx of r.parsed){
    const t=normalize(tx);
    invariant(!seen.has(t.txid)&&t.height<=previousHeight,"Repeated or out-of-order record");
    invariant(t.coinbase?t.outputs.some(v=>v.address===address):[...t.inputs,...t.outputs].some(v=>v.address===address),"Address mismatch");
    seen.add(t.txid);previousHeight=t.height;
    if(t.height<lo)crossed=true;
    if(t.height>=lo&&t.height<hi)rows.push(t);
   }
   if(crossed||r.parsed.length<25){complete=true;stopReason=crossed?"lower-bound-crossed":"provider-history-exhausted";break;}
   cursor=r.parsed.at(-1).txid;
   await delay(350);
  }catch(e){stopReason=String(e.message??e);break;}
 }
 const a=features(rows.filter(t=>t.height<mid),address),b=features(rows.filter(t=>t.height>=mid),address);
 return {kind:"bounded-address-acquisition",network:"bitcoin-mainnet",address,windows:[[lo,mid],[mid,hi]],tipObservation:{url:tip.url,retrievedAt:tip.retrievedAt,sha256:tip.sha256,height:tip.parsed,raw:tip.raw},pages,observedTransactions:rows.length,providerCoverageComplete:complete,stopReason,features:complete?[a,b]:null,minimumActivityMet:complete?a.transactions>=30&&b.transactions>=30:null,scope:"Provider-reported history over explicit block-height windows only. No independent chain completeness proof, sampling claim, ownership, identity or classifier output. Raw pages are local research artifacts; review before sharing."};
}
async function main(){
 const [mode,...args]=process.argv.slice(2);
 if(mode==="--self-test"){console.log(JSON.stringify(selfTest()));return;}
 let result,out;
 if(mode==="parity"&&args.length===2){result=await parity(args[0]);out=args[1];}
 else if(mode==="collect"&&args.length===6){const [address,lo,mid,hi,cap,path]=args;result=await collect(address,Number(lo),Number(mid),Number(hi),Number(cap));out=path;}
 else throw new Error("Usage: node scripts/research/ar041-wallet-dna.mjs --self-test | parity TXID OUT.json | collect ADDRESS LO MID HI MAX_PAGES OUT.json");
 await writeFile(out,JSON.stringify({schemaVersion:1,...result},null,2)+"\n",{flag:"wx",mode:0o600});
 console.log(JSON.stringify({kind:result.kind,output:out,agreement:result.agreement??null,providerCoverageComplete:result.providerCoverageComplete??null}));
 if(result.kind==="provider-parity-smoke"?result.agreement!==true:!result.providerCoverageComplete)process.exitCode=2;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
