import assert from "node:assert/strict";
import test from "node:test";
import cases from "./method-cases.json";
import guides from "./method-guides.json";
import {methodSlugs,methodLocales,methodEntries,isMethodSlug,isMethodLocale,methodPath,methodApiPath,hasMethodGuide} from "./methodRegistry";

const sum=(v:number[])=>v.reduce((a,b)=>a+b,0);
test("six distinct cases, eighteen localized articles and no unknown route fallback",()=>{
 assert.equal(methodSlugs.length,44);
 assert.equal(methodEntries.length,56);
 assert.equal(new Set(methodEntries.map(e=>e.path)).size,56);
 assert.deepEqual(Object.keys(guides),methodSlugs.slice(0,6));
 for(const slug of Object.keys(cases) as (keyof typeof cases)[]){
  assert.ok(isMethodSlug(slug));
  assert.equal(cases[slug].kind,"synthetic-methodology-example");
  assert.equal(cases[slug].slug,slug);
  assert.ok(cases[slug].scope.includes("not blockchain observations"));
  assert.ok(cases[slug].sourceRefs.length>0);
  for(const source of cases[slug].sourceRefs) assert.equal(new URL(source.url).protocol,"https:");
  assert.deepEqual(Object.keys(guides[slug]),[...methodLocales]);
  for(const locale of methodLocales){
   assert.ok(isMethodLocale(locale));
   const guide=guides[slug][locale];
   for(const field of ["title","description","method","example","limits"] as const) assert.ok(guide[field].trim().length>15);
   assert.equal(methodPath(slug,locale),"/research/methods/"+slug+"/"+locale);
  }
  assert.equal(methodApiPath(slug),"/api/public/research/methods/"+slug);
 }
 for(const invalid of ["__proto__","constructor","toString","unpublished"]) assert.equal(isMethodSlug(invalid),false);
 assert.equal(isMethodLocale("de"),false);
 for(const slug of methodSlugs.slice(6)){assert.ok(hasMethodGuide(slug,"en"));assert.equal(hasMethodGuide(slug,"tr"),false);assert.equal(hasMethodGuide(slug,"es"),false); }
});
test("Bitcoin output interpretation and fee examples reproduce exact integer totals",()=>{
 const change=cases["bitcoin-change-ambiguity"];
 assert.equal(change.inputs.inputSats-sum(change.inputs.outputSats),change.expected.feeSats);
 assert.deepEqual(change.inputs.outputSats,change.expected.possiblePaymentSats);
 const fee=cases["bitcoin-fee-reconstruction"];
 assert.equal(sum(fee.inputs.inputSats),fee.expected.inputTotalSats);
 assert.equal(sum(fee.inputs.outputSats),fee.expected.outputTotalSats);
 assert.equal(sum(fee.inputs.inputSats)-sum(fee.inputs.outputSats),fee.expected.feeSats);
 assert.equal(fee.expected.feeSats/fee.inputs.virtualBytes,fee.expected.feeSatsPerVbyte);
});
test("Solana account aggregation separates account count and authority count",()=>{
 const c=cases["spl-account-owner"];
 const balances=new Map<string,number>();
 for(const a of c.inputs.accounts) balances.set(a.authority,(balances.get(a.authority)??0)+a.balance);
 const total=sum(c.inputs.accounts.map(a=>a.balance));
 assert.equal(total,c.expected.total);
 assert.equal(new Set(c.inputs.accounts.map(a=>a.account)).size,c.expected.accounts);
 assert.equal(balances.size,c.expected.distinctAuthorities);
 assert.equal(100*Math.max(...c.inputs.accounts.map(a=>a.balance))/total,c.expected.topAccountSharePercent);
 assert.equal(100*Math.max(...balances.values())/total,c.expected.topAuthoritySharePercent);
});
test("Unavailable authority data is not evidence of revocation",()=>{
 const c=cases["spl-mint-freeze-authority"];
 const second=c.inputs.observations.find(o=>o.slot===200);
 assert.ok(second);
 assert.equal(second.mintAuthority===null,c.expected.mintAuthorityAbsentAt200);
 assert.equal(typeof second.freezeAuthority==="string",c.expected.freezeAuthorityPresentAt200);
 assert.equal(second.accountFrozen,c.expected.accountFrozenAt200);
 assert.equal(c.inputs.observations.find(o=>o.slot===300)?.available===false?"unknown":"available",c.expected.slot300);
});
test("Allowance upper bounds and supply changes reproduce fixture results",()=>{
 const a=cases["erc20-allowance-evidence"];
 assert.deepEqual(a.inputs.snapshots.map(s=>Math.min(s.balance,s.allowance)),a.expected.simpleSpendUpperBounds);
 assert.equal(a.inputs.snapshots.length,a.expected.observations);
 const c=cases["token-supply-changes"];
 const values=c.inputs.snapshots.map(s=>s.totalSupply);
 assert.deepEqual(values.slice(1).map((v,i)=>v-values[i]),c.expected.intervalChanges);
 const net=values[values.length-1]-values[0];
 assert.equal(net,c.expected.netChange);
 assert.equal(100*net/values[0],c.expected.netChangePercent);
});
