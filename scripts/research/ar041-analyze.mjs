// AR041 exploratory statistics. Offline only; aggregate output; no identity scoring.
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {resolve,dirname} from "node:path";
import {normalize,features} from "./ar041-wallet-dna.mjs";
function check(ok,msg){if(!ok)throw new Error(msg);}
const keys=["transactions","activeUtcDays","medianInterarrivalSeconds","medianObservedOutputSats","medianInputCount","medianOutputCount","otherScriptDiversity"];
const sha=s=>createHash("sha256").update(s).digest("hex");
function analyze(rows,seed,rank){
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const good=r=>r.features&&r.features.length===2&&r.features.every(f=>keys.every(k=>typeof f[k]==="number"&&Number.isFinite(f[k])&&f[k]>=0)&&f.transactions>=30);
 const eligible=rows.filter(good),train=eligible.filter(r=>r.split==="train"),hold=eligible.filter(r=>r.split==="holdout");
 const summary={total:rows.length,eligible:eligible.length,excluded:rows.length-eligible.length,train:train.length,holdout:hold.length};
 if(train.length<20||hold.length<20)return {...summary,status:"insufficient-data",result:null};
 const vector=f=>keys.map(k=>Math.log1p(f[k]));
 const t=train.map(r=>vector(r.features[0]));
 const scale=keys.map((_,i)=>{const a=t.map(v=>v[i]),m=mean(a),sd=Math.sqrt(mean(a.map(x=>(x-m)**2)));return {m,sd};});
 const use=scale.map((s,i)=>s.sd>1e-12?i:-1).filter(i=>i>=0);
 if(use.length<3)return {...summary,status:"insufficient-feature-variation",result:null};
 const standard=f=>{const v=vector(f);return use.map(i=>(v[i]-scale[i].m)/scale[i].sd);};
 const distance=(a,b)=>Math.sqrt(mean(a.map((x,i)=>(x-b[i])**2)));
 const groups=new Map();
 for(const r of hold){const group=groups.get(r.stratum)??[];group.push(r);groups.set(r.stratum,group);}
 const pairs=[];
 for(const [stratum,group] of [...groups.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const ordered=group.map(r=>({r,sort:rank(seed+"|"+stratum+"|"+r.id)})).sort((a,b)=>a.sort<b.sort?-1:a.sort>b.sort?1:0).map(x=>x.r);
  for(let i=0;i+1<ordered.length;i+=2){
   const [a,b]=[ordered[i],ordered[i+1]],a0=standard(a.features[0]),a1=standard(a.features[1]),b0=standard(b.features[0]),b1=standard(b.features[1]);
   const same=(distance(a0,a1)+distance(b0,b1))/2,swapped=(distance(a0,b1)+distance(b0,a1))/2;
   pairs.push({same,swapped,delta:swapped-same});
  }
 }
 const common={...summary,matchedPairs:pairs.length,unmatchedHoldout:hold.length-2*pairs.length,features:use.map(i=>keys[i])};
 if(pairs.length<10)return {...common,status:"insufficient-matched-pairs",result:null};
 const deltas=pairs.map(p=>p.delta),observed=mean(deltas);
 // Deterministic Monte Carlo randomization conditional on within-pair exchangeability.
 let state=parseInt(rank(seed+"|randomization").slice(0,8),16)>>>0;if(!state)state=1;
 const rand=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state>>>0;};
 const draws=9999;let extreme=0;
 for(let j=0;j<draws;j++){const perm=mean(deltas.map(d=>(rand()&1)?d:-d));if(perm>=observed-1e-12)extreme++;}
 return {...common,status:"exploratory-comparison",result:{meanSameAddressDistance:mean(pairs.map(p=>p.same)),meanSwappedAddressDistance:mean(pairs.map(p=>p.swapped)),meanDifference:observed,conditionalMonteCarloP:(extreme+1)/(draws+1),draws},scope:"Address-level descriptive temporal repeatability in eligible selected observations only. Conditional randomization assumes exchangeability and ignores network dependence; not confirmatory inference, identity, ownership, classifier accuracy or population prevalence."};
}
function selfTest(rank){
 const fixture=Array.from({length:48},(_,i)=>{
  const x={transactions:30+i,activeUtcDays:5+i%13,medianInterarrivalSeconds:100+i*3,medianObservedOutputSats:1000+i*19,medianInputCount:1+i%5,medianOutputCount:1+i%7,otherScriptDiversity:3+i};
  return {id:"fiction-"+i,split:i<24?"train":"holdout",stratum:"test",features:[x,{...x}]};
 });
 const r=analyze(fixture,"fixture",rank);
 check(r.status==="exploratory-comparison"&&r.matchedPairs===12&&r.result.meanSameAddressDistance===0&&r.result.meanDifference>0,"repeatable fixture");
 check(JSON.stringify(r)===JSON.stringify(analyze(fixture,"fixture",rank)),"deterministic");
 check(analyze(fixture.slice(0,30),"fixture",rank).result===null,"minimum sample");
 const bad=fixture.map(x=>({...x,features:null}));
 check(analyze(bad,"fixture",rank).eligible===0,"missing data");
 const flat=fixture.map(x=>({...x,features:[fixture[0].features[0],fixture[0].features[0]]}));
 check(analyze(flat,"fixture",rank).status==="insufficient-feature-variation","constant feature");
 const unpaired=fixture.map((x,i)=>({...x,stratum:"unique-"+i}));
 check(analyze(unpaired,"fixture",rank).status==="insufficient-matched-pairs","unpaired control");
 return {pass:true,checks:6,kind:"synthetic-self-test"};
}
function replay(c,address,windows){
 check(c.schemaVersion===1&&c.kind==="bounded-address-acquisition"&&c.network==="bitcoin-mainnet"&&c.address===address,"Capture identity/scope mismatch");
 check(JSON.stringify(c.windows)===JSON.stringify(windows),"Capture window mismatch");
 if(c.providerCoverageComplete!==true)return null;
 check(["lower-bound-crossed","provider-history-exhausted"].includes(c.stopReason),"Unrecognized coverage stop");
 const [[lo,mid],[,hi]]=windows,base="https://blockstream.info/api";
 const tip=c.tipObservation;
 check(tip?.url===base+"/blocks/tip/height"&&typeof tip.raw==="string"&&sha(tip.raw)===tip.sha256&&JSON.parse(tip.raw)===tip.height&&Number.isSafeInteger(tip.height)&&tip.height>=hi+5,"Invalid tip evidence");
 check(Array.isArray(c.pages)&&c.pages.length>0&&c.pages.length<=20,"Invalid page count");
 const seen=new Set(),rows=[];let previous=Infinity,cursor=null,ended=false,stop=null;
 for(const page of c.pages){
  check(!ended&&page.url===base+"/address/"+encodeURIComponent(address)+"/txs/chain"+(cursor?"/"+cursor:""),"Pagination mismatch");
  check(typeof page.raw==="string"&&sha(page.raw)===page.sha256,"Raw-response digest mismatch");
  const data=JSON.parse(page.raw);check(Array.isArray(data)&&data.length<=25,"Malformed page");
  let crossed=false;
  for(const tx of data){
   const t=normalize(tx);
   check(t.height<=tip.height&&t.height<=previous&&!seen.has(t.txid),"Duplicate, future or unordered transaction");
   check(t.coinbase?t.outputs.some(o=>o.address===address):[...t.inputs,...t.outputs].some(o=>o.address===address),"Transaction address mismatch");
   seen.add(t.txid);previous=t.height;
   if(t.height<lo)crossed=true;
   if(t.height>=lo&&t.height<hi)rows.push(t);
  }
  ended=crossed||data.length<25;
  if(ended)stop=crossed?"lower-bound-crossed":"provider-history-exhausted";
  cursor=data.at(-1)?.txid??null;
 }
 check(ended&&stop===c.stopReason&&rows.length===c.observedTransactions,"Coverage replay mismatch");
 const computed=[features(rows.filter(t=>t.height<mid),address),features(rows.filter(t=>t.height>=mid),address)];
 check(JSON.stringify(computed)===JSON.stringify(c.features),"Feature replay mismatch");
 return computed;
}
async function main(){
 const [manifestFile,out,...extra]=process.argv.slice(2);
 if(manifestFile==="--self-test"){
  const summary=selfTest(sha);
  const address="1FictionalFixture",base="https://blockstream.info/api",h="a".repeat(64),b="b".repeat(64);
  const rawTx={txid:h,fee:10,status:{confirmed:true,block_hash:b,block_height:110,block_time:86400},vin:[{txid:b,vout:0,prevout:{value:100,scriptpubkey:"aa",scriptpubkey_address:address}}],vout:[{value:90,scriptpubkey:"bb",scriptpubkey_address:"B"}]};
  const windows=[[100,120],[120,140]],raw=JSON.stringify([rawTx]),tipRaw="150";
  const capture={schemaVersion:1,kind:"bounded-address-acquisition",network:"bitcoin-mainnet",address,windows,providerCoverageComplete:true,stopReason:"provider-history-exhausted",observedTransactions:1,tipObservation:{url:base+"/blocks/tip/height",raw:tipRaw,sha256:sha(tipRaw),height:150},pages:[{url:base+"/address/"+address+"/txs/chain",raw,sha256:sha(raw)}],features:[features([normalize(rawTx)],address),features([],address)]};
  check(JSON.stringify(replay(capture,address,windows))===JSON.stringify(capture.features),"Valid raw capture replay");
  check(replay({...capture,providerCoverageComplete:false},address,windows)===null,"Incomplete coverage");
  for(const bad of [{...capture,pages:[{...capture.pages[0],sha256:"bad"}]},{...capture,features:[]},{...capture,windows:[[1,2],[2,3]]},{...capture,stopReason:"lower-bound-crossed"}]){
   let rejected=false;try{replay(bad,address,windows);}catch{rejected=true;}check(rejected,"Invalid raw capture accepted");
  }
  console.log(JSON.stringify({...summary,checks:summary.checks+6}));return;
 }
 check(manifestFile&&out&&!extra.length,"Usage: node scripts/research/ar041-analyze.mjs MANIFEST.json OUT.json | --self-test");
 const raw=await readFile(manifestFile,"utf8"),m=JSON.parse(raw);
 check(m.schemaVersion===1&&m.kind==="ar041-preregistered-cohort"&&m.network==="bitcoin-mainnet"&&typeof m.seed==="string"&&m.seed.length>=8&&typeof m.protocolReference==="string"&&m.protocolReference.length>0,"Invalid manifest");
 const w=m.windows;check(Array.isArray(w)&&w.length===2&&w.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isSafeInteger))&&w[0][0]>=0&&w[0][0]<w[0][1]&&w[0][1]===w[1][0]&&w[1][0]<w[1][1],"Invalid windows");
 check(Array.isArray(m.entries)&&m.entries.length<=1000,"Invalid cohort size");
 const ids=new Set(),addresses=new Set(),rows=[],exclusionCounts={missingCapture:0,incompleteCoverage:0};
 for(const e of m.entries){
  check(typeof e.id==="string"&&e.id.length>0&&!ids.has(e.id)&&typeof e.address==="string"&&/^[A-Za-z0-9]{14,90}$/.test(e.address)&&!addresses.has(e.address)&&["train","holdout"].includes(e.split)&&typeof e.stratum==="string"&&e.stratum.length>0,"Malformed or duplicate cohort member");
  ids.add(e.id);addresses.add(e.address);
  let f=null;
  if(e.capture===null)exclusionCounts.missingCapture++;
  else {
   check(typeof e.capture==="string"&&e.capture.length>0,"Invalid capture path");
   const capture=JSON.parse(await readFile(resolve(dirname(manifestFile),e.capture),"utf8"));
   f=replay(capture,e.address,w);
   if(f===null)exclusionCounts.incompleteCoverage++;
  }
  rows.push({id:e.id,split:e.split,stratum:e.stratum,features:f});
 }
 const result=analyze(rows,m.seed,sha);
 const report={schemaVersion:1,kind:"ar041-exploratory-aggregate",manifestSha256:sha(raw),network:m.network,windows:w,exclusionCounts,...result,limitations:"A local manifest hash alone does not establish preregistration timing, sampling representativeness, source authenticity, or independent chain completeness. Invalid evidence aborts; incomplete evidence is excluded, never zero-filled. Raw data and addresses are omitted from aggregate output."};
 await writeFile(out,JSON.stringify(report,null,2)+"\n",{flag:"wx",mode:0o600});
 console.log(JSON.stringify({status:report.status,eligible:report.eligible,output:out}));
 if(!report.result)process.exitCode=2;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
