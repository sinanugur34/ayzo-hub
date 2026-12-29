import assert from "node:assert/strict";
import test from "node:test";
import { classifyAiReferral, AI_REFERRAL_SOURCES } from "./aiReferral";
import { sanitizeProductEventPayload } from "../productAnalyticsCore";

test("AI referral classification returns only fixed categories and ignores raw path/query", () => {
  assert.equal(classifyAiReferral("https://chatgpt.com/c/private?address=secret"), "ai_referral_chatgpt");
  assert.equal(classifyAiReferral("https://chat.openai.com/"), "ai_referral_chatgpt");
  assert.equal(classifyAiReferral("https://claude.ai/chat/private"), "ai_referral_claude");
  assert.equal(classifyAiReferral("https://gemini.google.com/app/private"), "ai_referral_gemini");
  assert.equal(classifyAiReferral("https://www.perplexity.ai/search/private"), "ai_referral_perplexity");
  for (const url of ["", "https://google.com/search?q=ai", "https://ayzo.io/", "https://chatgpt.com.evil.test/", "https://evil.test/?source=chatgpt.com", "https://chatgpt.com@evil.test/", "https://evil.test@chatgpt.com/", "http://chatgpt.com/", "https://chatgpt.com:8080/", "file:///chatgpt.com"]) {
    assert.equal(classifyAiReferral(url), "ai_referral_not_detected");
  }
  assert.ok(AI_REFERRAL_SOURCES.includes("ai_referral_deepseek"));
});

test("only fixed AI source labels are retained on product session event", () => {
  const base = { eventName: "product_session_started", sessionId: "123e4567-e89b-42d3-a456-426614174000" };
  assert.deepEqual(sanitizeProductEventPayload({ ...base, properties: { surface: "web", source: "ai_referral_chatgpt", referrer: "https://private.test/secret", address: "0xprivate" } })?.properties, { surface: "web", source: "ai_referral_chatgpt" });
  assert.deepEqual(sanitizeProductEventPayload({ ...base, properties: { surface: "web", source: "https://private.test/secret" } })?.properties, { surface: "web" });
  assert.deepEqual(sanitizeProductEventPayload({ ...base, properties: { surface: "web", source: "ai_referral_unknown_address" } })?.properties, { surface: "web" });
});
