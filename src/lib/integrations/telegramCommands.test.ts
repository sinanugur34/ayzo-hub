import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePrivateTelegramCommand } from "./telegramCommands";
test("personal Telegram bot accepts only explicit confirmation from allowed private user", () => {
  const update = (text:string,type="private",id=123) => ({message:{chat:{id,type},from:{id,is_bot:false},text}});
  const cmd = "/analyze ethereum 0x"+"ab".repeat(20);
  assert.equal(parsePrivateTelegramCommand(update(cmd+" CONFIRM"),"123")?.kind,"analyze");
  assert.equal(parsePrivateTelegramCommand(update(cmd),"123")?.kind,"help");
  assert.equal(parsePrivateTelegramCommand(update(cmd+" CONFIRM","group"),"123"),null);
  assert.equal(parsePrivateTelegramCommand(update(cmd+" CONFIRM","private",456),"123"),null);
  assert.equal(parsePrivateTelegramCommand(update("/analyze near example.near CONFIRM"),"123")?.kind,"help");
});