import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const gallery = readFileSync(new URL("../components/ExampleInvestigationGallery.tsx", import.meta.url), "utf8");

test("home links to a clearly labeled sample investigation without using an analysis credit", () => {
  assert.match(home, /href="#sample-report"/);
  assert.match(home, /Preview a sample investigation/);
  assert.match(home, /Illustrative only · No analysis credit used/);
  assert.match(gallery, /id="sample-report"/);
});

test("mobile address input stays a compact single-line control", () => {
  assert.doesNotMatch(home, /h-\[200px\] min-w-0 flex-1/);
  assert.match(home, /h-14 min-w-0 flex-1/);
});
