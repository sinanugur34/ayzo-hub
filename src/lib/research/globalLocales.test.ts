import assert from "node:assert/strict";
import test from "node:test";
import { researchLocales, researchLanguages, researchSlugs, researchIndexPath, researchLanguageTag, isResearchLocale, extraResearchCopy } from "./globalLocales";
import guides from "./localized-guides.json";

test("20 explicitly supported research index locales, reciprocal canonical links and no fallback", () => {
  assert.equal(researchLocales.length,20);
  assert.equal(new Set(researchLocales).size,20);
  assert.equal(Object.keys(researchLanguages).length,21);
  assert.equal(researchLanguages["x-default"],"https://app.ayzo.io/research");
  for(const locale of researchLocales) {
    assert.ok(isResearchLocale(locale));
    assert.equal(researchLanguages[researchLanguageTag(locale)],"https://app.ayzo.io"+researchIndexPath(locale));
  }
  for(const invalid of ["__proto__","constructor","en-US","unknown","zh","tr/bitcoin-block-170"]) assert.equal(isResearchLocale(invalid),false);
  assert.equal(extraResearchCopy.ar.dir,"rtl"); assert.equal(extraResearchCopy.fa.dir,"rtl");
});
test("17 new localized indexes contain all six distinct substantive summaries", () => {
  assert.equal(Object.keys(extraResearchCopy).length,17);
  for(const copy of Object.values(extraResearchCopy)) {
    assert.ok(copy.title.trim() && copy.notice.trim() && copy.read.trim());
    assert.equal(copy.items.length,6);
    assert.equal(new Set(copy.items.map(item=>item[0])).size,6);
    for(const item of copy.items) { assert.equal(item.length,2); assert.ok(item[0].length>3 && item[1].length>20); }
  }
});
test("12 substantive localized guides, no unpublished topic fallback", () => {
  assert.deepEqual(Object.keys(guides),["tr","es"]);
  for(const language of Object.values(guides)) {
    assert.deepEqual(Object.keys(language.articles),[...researchSlugs]);
    for(const guide of Object.values(language.articles)) {
      assert.ok(guide.title.length>10 && guide.description.length>20);
      for(const section of ["method","example","limits"] as const) {
        assert.ok(guide[section].length>=2);
        assert.ok(guide[section].every(p=>p.length>60));
      }
    }
  }
});
