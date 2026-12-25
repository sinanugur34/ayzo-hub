import { getAuthenticatedAccountContext } from "@/lib/account/auth";
import { canUseEvidenceLocker } from "@/lib/account/evidenceLockerAccess";
import { isEvidenceLockerUuid } from "@/lib/account/evidenceLocker";
import { createShareCode } from "@/lib/account/evidenceShare";
import { setEvidenceShare, revokeEvidenceShare } from "@/lib/account/evidenceShareStore";
import { checkRateLimit } from "@/lib/rateLimit";
import { readJsonObjectBody } from "@/lib/requestBody";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function POST(request: Request) {
  try {
    const { userId, supabase } = await getAuthenticatedAccountContext();
    if (!userId) return json({ error: "Unauthorized" }, 401);
    const parsed = await readJsonObjectBody(request, 2048);
    if (!parsed.ok) return parsed.response;
    const { itemId, action, confirmPublicDisclosure } = parsed.body;
    if (!isEvidenceLockerUuid(itemId)) return json({ error: "Invalid locker item." }, 400);
    const rate = await checkRateLimit({ key: "evidence-share-manage:" + userId, limit: 10, windowMs: 60_000 });
    if (!rate.allowed) return json({ error: "Too many sharing requests." }, 429);
    if (action === "revoke") {
      await revokeEvidenceShare(itemId, userId);
      return json({ ok: true });
    }
    if (action !== "create" || confirmPublicDisclosure !== true) return json({ error: "Explicit disclosure consent is required." }, 400);
    if (process.env.AYZO_EVIDENCE_SHARE_ENABLED !== "1") return json({ error: "Evidence sharing unavailable." }, 503);
    if (!await canUseEvidenceLocker(userId)) return json({ error: "Evidence sharing requires AYZO Advanced." }, 403);
    const { data, error } = await supabase.from("evidence_locker_items")
      .select("id,source_saved_analysis_id,snapshot,snapshot_sha256").eq("id", itemId).eq("user_id", userId).maybeSingle();
    if (error) return json({ error: "Unable to load evidence." }, 503);
    if (!data) return json({ error: "Evidence not found." }, 404);
    const share = createShareCode(data, userId, process.env.AYZO_EVIDENCE_LOCKER_KEY);
    if (!share) return json({ error: "Only authenticated evidence can be shared." }, 400);
    await setEvidenceShare(share.record);
    return json({ ok: true, shareCode: share.code, expiresAt: new Date(share.record.expiresAt).toISOString() }, 201);
  } catch { return json({ error: "Evidence sharing unavailable." }, 503); }
}
