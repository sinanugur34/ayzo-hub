import { isValidApiKeyToken } from "../src/lib/account/apiKeys";
import { isRecord } from "../src/lib/account/validation";
import { publicApiNetworks } from "../src/lib/account/publicApiContract";
import { readBoundedJson } from "../src/lib/research/boundedResponse";
import { parsePrivateTelegramCommand, TELEGRAM_HELP } from "../src/lib/integrations/telegramCommands";

const token = process.env.AYZO_TELEGRAM_BOT_TOKEN;
const chatId = process.env.AYZO_TELEGRAM_CHAT_ID;
const apiKey = process.env.AYZO_API_KEY;

async function main() {
  if (!token || !/^\d{5,20}:[A-Za-z0-9_-]{20,100}$/.test(token) ||
      !chatId || !/^[1-9]\d{0,19}$/.test(chatId) || !isValidApiKeyToken(apiKey)) throw Error("Configure private Telegram bot, allowed chat ID and personal Advanced API key.");
  const telegram = async (method: "getUpdates" | "sendMessage", payload: Record<string, unknown>) => {
    const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(40_000),
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    const result = await readBoundedJson(response, 512 * 1024);
    if (!isRecord(result) || result.ok !== true) throw Error("Telegram request unavailable.");
    return result.result;
  };
  const reply = (text: string) => telegram("sendMessage", { chat_id: chatId, text: text.slice(0, 3500), link_preview_options: { is_disabled: true } });
  // Drop preexisting messages on startup so old commands cannot consume quota.
  const initial = await telegram("getUpdates", { offset: -1, timeout: 0, limit: 1, allowed_updates: ["message"] });
  let offset = 0;
  if (Array.isArray(initial) && isRecord(initial[0]) && typeof initial[0].update_id === "number") offset = initial[0].update_id + 1;
  await telegram("getUpdates", { offset, timeout: 0, limit: 1, allowed_updates: ["message"] });
  while (true) {
    const updates = await telegram("getUpdates", { offset, timeout: 25, limit: 20, allowed_updates: ["message"] });
    if (!Array.isArray(updates)) throw Error("Unexpected Telegram response.");
    for (const update of updates) {
      if (!isRecord(update) || typeof update.update_id !== "number" || !Number.isSafeInteger(update.update_id) || update.update_id < offset) continue;
      offset = update.update_id + 1;
      const command = parsePrivateTelegramCommand(update, chatId);
      if (!command) continue;
      // Acknowledge before attempting a quota-consuming request. No replay on restart.
      await telegram("getUpdates", { offset, timeout: 0, limit: 1, allowed_updates: ["message"] });
      if (command.kind === "help") { await reply(TELEGRAM_HELP); continue; }
      if (command.kind === "networks") { await reply(publicApiNetworks.join(", ")); continue; }
      if (command.kind !== "analyze") continue;
      try {
        const response = await fetch("https://app.ayzo.io/api/v1/intelligence", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(120_000),
          headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({ network: command.network, address: command.address }),
        });
        if (!response.ok) { await reply("AYZO API HTTP " + response.status + ". No automatic retry."); continue; }
        const body = await readBoundedJson(response, 2 * 1024 * 1024);
        if (!isRecord(body)) throw Error("Unexpected API response.");
        const coverage = ["full", "partial", "limited", "unavailable"].includes(String(body.coverage)) ? String(body.coverage) : "not reported";
        const quota = isRecord(body.api) && isRecord(body.api.quota) && typeof body.api.quota.remaining === "number" ? String(body.api.quota.remaining) : "not reported";
        await reply("AYZO " + command.network + " analysis returned. Coverage: " + coverage + ". Remaining quota: " + quota + ". View detailed evidence in the Hub; no raw research payload or credentials sent to Telegram.");
      } catch { await reply("Analysis outcome unavailable. Quota may have been used. Do not automatically retry."); }
    }
  }
}
void main().catch(() => { console.error("Telegram worker stopped. Check configuration/connectivity without logging tokens or request payloads."); process.exitCode = 1; });
