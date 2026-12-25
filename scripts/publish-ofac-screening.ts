import { readFileSync, statSync } from "node:fs";
import { Redis } from "@upstash/redis";
import { parseOfacSnapshot } from "../src/lib/research/ofacScreening";
import { redisRuntimePrefix } from "../src/lib/redisRuntimeNamespace";

async function main() {
  const [file, flag] = process.argv.slice(2);
  if (!file || statSync(file).size > 8 * 1024 * 1024) throw Error("Provide bounded operator-reviewed normalized snapshot JSON.");
  const snapshot = parseOfacSnapshot(JSON.parse(readFileSync(file, "utf8")));
  if (!snapshot) throw Error("Invalid, empty or stale snapshot. Nothing published.");
  const ttl = Math.floor((Date.parse(snapshot.retrievedAt) + 86400000 - Date.now()) / 1000);
  if (ttl <= 0) throw Error("Snapshot expired.");
  if (flag !== "--publish-preview") { console.log("Validated " + snapshot.records.length + " identifiers. No write performed."); return; }
  if (process.env.VERCEL_ENV !== "preview") throw Error("Only explicitly configured isolated preview publication is supported.");
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw Error("Preview Redis not configured.");
  await new Redis({ url, token }).set("ayzo:" + redisRuntimePrefix("preview") + "ofac-sdn-snapshot:v1", snapshot, { ex: ttl });
  console.log("Published preview snapshot. Expires in " + ttl + " seconds.");
}
void main().catch(error => { console.error(error instanceof Error ? error.message : "Publication unavailable."); process.exitCode = 1; });
