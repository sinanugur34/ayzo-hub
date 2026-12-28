import assert from "node:assert/strict";
import test from "node:test";
import { summarize } from "./summarize-ai-visibility.mjs";
const prompts = [{id:"p01",branded:false},{id:"p21",branded:true}];
const sample = {prompt_id:"p01",platform:"fixture",model:"fixture",mode:"web",timestamp_utc:"2026-12-28T00:00:00Z",repeat:1,status:"completed",mentioned:true,cited_ayzo:true,recommended:true,claims_correct:true,citation_urls:["https://ayzo.io/"],evidence_reference:"synthetic-test-only"};
test("separates branded and unbranded and excludes unavailable answers", () => {
  const results = summarize(prompts, [sample, {...sample,repeat:2,status:"unavailable"}, {...sample,repeat:3,mentioned:false,cited_ayzo:false,recommended:false,claims_correct:null,citation_urls:[]}, {...sample,prompt_id:"p21",claims_correct:null}]).results;
  assert.equal(results[0].completed,2);
  assert.equal(results[0].mentionRatePct,50);
  assert.equal(results[0].citationRatePct,50);
  assert.equal(results[0].recommendationRatePct,50);
  assert.equal(results[0].claimAccuracyPct,100);
  assert.equal(results[1].accuracyUnknown,1);
  assert.equal(results[1].claimAccuracyPct,null);
});
test("no answers or only failures are not zero visibility", () => {
  assert.deepEqual(summarize(prompts, []).results,[]);
  assert.equal(summarize(prompts,[{...sample,status:"failed"}]).results[0].mentionRatePct,null);
});
test("rejects duplicate observations and unsupported citation claims", () => {
  assert.throws(()=>summarize(prompts,[sample,sample]),/Duplicate/);
  assert.throws(()=>summarize(prompts,[{...sample,citation_urls:["https://ayzo.io.example.org/"]}]),/Citation flag/);
  assert.throws(()=>summarize(prompts,[{...sample,evidence_reference:""}]),/evidence reference/);
});
