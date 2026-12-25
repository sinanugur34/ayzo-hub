import { getAuthenticatedAccountContext } from "@/lib/account/auth";
import { canUseEvidenceLocker } from "@/lib/account/evidenceLockerAccess";
import { readJsonObjectBody } from "@/lib/requestBody";
import { checkRateLimit } from "@/lib/rateLimit";
import { normalizeBridgeRequest, lookupWormholeTrace } from "@/lib/research/wormholeTrace";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function POST(request: Request) {
  if (process.env.AYZO_BRIDGE_TRACE_ENABLED !== "1") return json({ error: "Bridge tracing unavailable." }, 503);
  try {
    const { userId } = await getAuthenticatedAccountContext();
    if (!userId) return json({ error: "Unauthorized" }, 401);
    if (!await canUseEvidenceLocker(userId)) return json({ error: "Advanced pilot required." }, 403);
    const parsed = await readJsonObjectBody(request, 2048);
    if (!parsed.ok) return parsed.response;
    const input = normalizeBridgeRequest(parsed.body.network, parsed.body.transactionHash);
    if (!input || parsed.body.confirmProviderDisclosure !== true) return json({ error: "Valid source transaction and explicit provider disclosure consent required." }, 400);
    const rate = await checkRateLimit({ key: "bridge-trace:" + userId, limit: 5, windowMs: 60_000 });
    if (!rate.allowed) return json({ error: "Too many trace requests." }, 429);
    return json(await lookupWormholeTrace(input));
  } catch { return json({ error: "Bridge tracing unavailable." }, 503); }
}
