import { Redis } from "@upstash/redis";
import { getAuthenticatedAccountContext } from "@/lib/account/auth";
import { canUseEvidenceLocker } from "@/lib/account/evidenceLockerAccess";
import { readJsonObjectBody } from "@/lib/requestBody";
import { checkRateLimit } from "@/lib/rateLimit";
import { redisRuntimePrefix } from "@/lib/redisRuntimeNamespace";
import { screeningAddress, screenOfacAddress } from "@/lib/research/ofacScreening";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function POST(request: Request) {
  if (process.env.AYZO_OFAC_SCREENING_ENABLED !== "1") return json({ error: "Screening unavailable." }, 503);
  try {
    const { userId } = await getAuthenticatedAccountContext();
    if (!userId) return json({ error: "Unauthorized" }, 401);
    if (!await canUseEvidenceLocker(userId)) return json({ error: "Advanced pilot required." }, 403);
    const parsed = await readJsonObjectBody(request, 2048);
    if (!parsed.ok) return parsed.response;
    const { network, address } = parsed.body;
    if (typeof network !== "string" || typeof address !== "string" || !screeningAddress(network, address)) return json({ error: "Unsupported currency or invalid address." }, 400);
    const rate = await checkRateLimit({ key: "ofac-screen:" + userId, limit: 10, windowMs: 60_000 });
    if (!rate.allowed) return json({ error: "Too many screening requests." }, 429);
    const url = process.env.KV_REST_API_URL;
    const token = process.env.KV_REST_API_TOKEN;
    if (!url || !token) return json({ error: "Screening unavailable." }, 503);
    const prefix = redisRuntimePrefix(process.env.VERCEL_ENV ?? (process.env.NODE_ENV === "production" ? "production" : "development"));
    const dataset = await new Redis({ url, token }).get("ayzo:" + prefix + "ofac-sdn-snapshot:v1");
    return json(screenOfacAddress(network, address, dataset));
  } catch { return json({ error: "Screening unavailable." }, 503); }
}
