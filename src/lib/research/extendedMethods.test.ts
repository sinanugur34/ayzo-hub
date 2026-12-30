import assert from "node:assert/strict";
import test from "node:test";
import extended from "./extended-methods.json";
import { researchSlugs } from "./globalLocales";
import {methodSlugs,methodEntries,methodCase,methodGuide,hasMethodGuide,isMethodSlug} from "./methodRegistry";

type Value = string|number|boolean;
function calculate(operation:string,values:Value[]):Value {
 const n=values.map(Number);
 switch(operation){
  case "sum":return n.reduce((a,b)=>a+b,0);
  case "difference":return n[0]-n[1];
  case "depth":return n[0]-n[1]+1;
  case "distinct":return new Set(values).size;
  case "gte":return n[0]>=n[1];
  case "lte":return n[0]<=n[1];
  case "equal":return values[0]===values[1];
  case "percent":return 100*n[0]/n[1];
  case "sum-percent":return 100*n.slice(1).reduce((a,b)=>a+b,0)/n[0];
  case "mul-div":return n[0]*n[1]/n[2];
  case "min":return Math.min(...n);
  case "count-true":return values.filter(v=>v===true).length;
  case "match-first":return values.slice(1).filter(v=>v===values[0]).length;
  case "pair-matches":{assert.equal(values.length%2,0);const half=values.length/2;return values.slice(0,half).filter((v,i)=>v===values[i+half]).length;}
  case "changes":return values.slice(1).filter((v,i)=>v!==values[i]).length;
  case "scaled":{const raw=BigInt(n[0]),decimals=n[1],scale=10n**BigInt(decimals);return (raw/scale).toString()+"."+(raw%scale).toString().padStart(decimals,"0");}
  default:throw new Error("Unknown illustrative operation: "+operation);
 }
}

test("50 unique research topics, 74 article versions and no fabricated translations",()=>{
 assert.equal(Object.keys(extended).length,38);
 assert.equal(new Set([...researchSlugs,...methodSlugs]).size,50);
 assert.equal(methodEntries.length+researchSlugs.length*3,74);
 for(const [slug,row] of Object.entries(extended)){
  assert.ok(isMethodSlug(slug));
  assert.equal(methodCase(slug).slug,slug);
  assert.equal(methodGuide(slug,"en").title,row.guide.title);
  assert.equal(hasMethodGuide(slug,"en"),true);
  assert.equal(hasMethodGuide(slug,"tr"),false);
  assert.equal(hasMethodGuide(slug,"es"),false);
  for(const field of ["method","example","limits"] as const) assert.ok(row.guide[field].length>=120,slug+" incomplete "+field);
  assert.ok(row.case.sourceRefs.length>0);
  assert.equal(row.case.kind,"synthetic-methodology-example");
 }
});
for(const [slug,row] of Object.entries(extended)){
 test("Reproduce synthetic check: "+slug,()=>{
  assert.equal(calculate(row.case.inputs.operation,row.case.inputs.values),row.case.expected.result);
 });
}
