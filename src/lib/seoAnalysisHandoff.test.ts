import assert from "node:assert/strict";
import test from "node:test";
import {
  AYZO_RESEARCH_ORIGIN, SEO_HANDOFF_SUBJECT,
  isSeoHandoffRequested, parseSeoHandoffMessage,
} from "./seoAnalysisHandoff";

const opener = {};
const address = "0x1234567890abcdef1234567890abcdef12345678";
const valid = { type: SEO_HANDOFF_SUBJECT, network: "ethereum", address };
const event = { origin: AYZO_RESEARCH_ORIGIN, source: opener, data: valid };

test("handoff requires an explicit, unambiguous opt-in", () => {
  assert.equal(isSeoHandoffRequested("?source=seo&handoff=1"), true);
  for (const search of ["?source=seo", "?handoff=1", "?source=other&handoff=1", "?source=seo&handoff=1&handoff=0", "?source=seo&source=other&handoff=1"]) {
    assert.equal(isSeoHandoffRequested(search), false);
  }
});

test("only the exact AYZO research origin and original opener can supply a subject", () => {
  assert.deepEqual(parseSeoHandoffMessage(event, opener), { network: "ethereum", address });
  for (const origin of ["https://evil.example", "https://ayzo.io.evil.example", "http://ayzo.io", "null"]) {
    assert.equal(parseSeoHandoffMessage({ ...event, origin }, opener), null);
  }
  assert.equal(parseSeoHandoffMessage({ ...event, source: {} }, opener), null);
  assert.equal(parseSeoHandoffMessage(event, null), null);
});

test("rejects unknown, inherited and development networks", () => {
  for (const network of ["near", "__proto__", "constructor", "unknown"]) {
    assert.equal(parseSeoHandoffMessage({ ...event, data: { ...valid, network } }, opener), null);
  }
});

test("validates the bounded transport envelope, preserving case-sensitive addresses", () => {
  for (const bad of ["", " ", "a".repeat(129), "<script>", "a b", "a\nb", 7, null]) {
    assert.equal(parseSeoHandoffMessage({ ...event, data: { ...valid, address: bad } }, opener), null);
  }
  assert.deepEqual(parseSeoHandoffMessage({ ...event, data: { ...valid, network: "hedera", address: "0.0.2" } }, opener), { network: "hedera", address: "0.0.2" });
  assert.deepEqual(parseSeoHandoffMessage({ ...event, data: { ...valid, network: "solana", address: " AbCd1234 " } }, opener), { network: "solana", address: "AbCd1234" });
  assert.equal(parseSeoHandoffMessage({ ...event, data: { ...valid, type: "other" } }, opener), null);
});
