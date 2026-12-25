import "server-only";
import { Redis } from "@upstash/redis";
import { redisRuntimePrefix } from "@/lib/redisRuntimeNamespace";
import { isEvidenceLockerUuid } from "./evidenceLocker";
import { parseShareRecord, SHARE_TTL_SECONDS } from "./evidenceShare";

function store() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw Error("Evidence sharing storage unavailable.");
  return new Redis({ url, token });
}
function key(itemId: string) {
  if (!isEvidenceLockerUuid(itemId)) throw Error("Invalid share item.");
  return "ayzo:" + redisRuntimePrefix(process.env.VERCEL_ENV ?? (process.env.NODE_ENV === "production" ? "production" : "development")) + "evidence-share:v1:" + itemId;
}
export async function getEvidenceShare(itemId: string) {
  return parseShareRecord(await store().get(key(itemId)));
}
export async function setEvidenceShare(value: NonNullable<ReturnType<typeof parseShareRecord>>) {
  // Replacing a share for the same item revokes the old capability.
  await store().set(key(value.itemId), value, { ex: SHARE_TTL_SECONDS });
}
export async function revokeEvidenceShare(itemId: string, userId: string) {
  const redis = store();
  // A compare-and-delete avoids deleting a concurrently replaced share.
  const k = key(itemId);
  const script = "local v=redis.call('GET',KEYS[1]); if not v then return 0 end; local ok,r=pcall(cjson.decode,v); if not ok or r.userId~=ARGV[1] then return 0 end; return redis.call('DEL',KEYS[1])";
  return Number(await redis.eval(script, [k], [userId])) === 1;
}
