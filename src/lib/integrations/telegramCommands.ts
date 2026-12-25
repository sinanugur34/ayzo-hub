import { publicApiNetworks } from "../account/publicApiContract";
import { isRecord } from "../account/validation";

export type TelegramCommand = { kind: "help" | "networks" } | { kind: "analyze"; network: string; address: string };
export function parsePrivateTelegramCommand(update: unknown, allowedChatId: string): TelegramCommand | null {
  if (!/^[1-9]\d{0,19}$/.test(allowedChatId) || !isRecord(update) || !isRecord(update.message)) return null;
  const message = update.message;
  if (!isRecord(message.chat) || message.chat.type !== "private" || String(message.chat.id) !== allowedChatId ||
      !isRecord(message.from) || message.from.is_bot !== false || String(message.from.id) !== allowedChatId ||
      typeof message.text !== "string" || message.text.length > 512) return null;
  const text = message.text.trim();
  if (text === "/start" || text === "/help") return { kind: "help" };
  if (text === "/networks") return { kind: "networks" };
  const match = /^\/analyze\s+([a-z0-9-]{1,32})\s+([A-Za-z0-9._:+/=-]{1,200})\s+CONFIRM$/.exec(text);
  if (!match || !publicApiNetworks.includes(match[1])) return { kind: "help" };
  return { kind: "analyze", network: match[1], address: match[2] };
}
export const TELEGRAM_HELP = "AYZO personal research bot. /networks lists installed catalog. /analyze <network> <address> CONFIRM sends the subject to AYZO using your Advanced API quota. Telegram can retain messages. Results are bounded evidence; no identity or safety verdict. No automatic retries.";
