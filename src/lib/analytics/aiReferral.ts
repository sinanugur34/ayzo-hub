// Only fixed categories leave the browser. Never store a referrer URL, query, path or arbitrary campaign string.
const HOSTS: Readonly<Record<string, string>> = Object.freeze({
  "chatgpt.com": "ai_referral_chatgpt", "chat.openai.com": "ai_referral_chatgpt",
  "claude.ai": "ai_referral_claude",
  "gemini.google.com": "ai_referral_gemini",
  "perplexity.ai": "ai_referral_perplexity", "www.perplexity.ai": "ai_referral_perplexity",
  "copilot.microsoft.com": "ai_referral_copilot",
  "grok.com": "ai_referral_grok",
  "chat.deepseek.com": "ai_referral_deepseek",
  "meta.ai": "ai_referral_meta", "www.meta.ai": "ai_referral_meta",
});
export const AI_REFERRAL_SOURCES = [...new Set(Object.values(HOSTS)), "ai_referral_not_detected"] as readonly string[];

export function classifyAiReferral(referrer: string): string {
  try {
    const url = new URL(referrer);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
        Object.prototype.hasOwnProperty.call(HOSTS, url.hostname)) {
      return HOSTS[url.hostname];
    }
  } catch { /* Missing or unparseable referrer is not evidence of non-AI traffic. */ }
  return "ai_referral_not_detected";
}
