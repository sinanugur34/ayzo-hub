import { createAdminClient } from "@/lib/supabase/admin";
import { getEvidenceShare } from "@/lib/account/evidenceShareStore";
import { authenticateShareCode, parseShareCode, publicShareProjection } from "@/lib/account/evidenceShare";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { readJsonObjectBody } from "@/lib/requestBody";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status: number) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" },
});
const unavailable = () => json({ error: "Share not found, expired or revoked." }, 404);

export async function POST(request: Request) {
  if (process.env.AYZO_EVIDENCE_SHARE_ENABLED !== "1") return unavailable();
  try {
    const rate = await checkRateLimit({ key: "evidence-share-read:" + getClientIp(request), limit: 30, windowMs: 60_000 });
    if (!rate.allowed) return json({ error: "Too many requests." }, 429);
    const parsed = await readJsonObjectBody(request, 2048);
    if (!parsed.ok) return parsed.response;
    const code = parseShareCode(parsed.body.code);
    if (!code) return unavailable();
    const record = authenticateShareCode(parsed.body.code, await getEvidenceShare(code.itemId));
    if (!record) return unavailable();
    // Admin access is limited to the authenticated capability's exact owner and row.
    const { data, error } = await createAdminClient().from("evidence_locker_items")
      .select("id,source_saved_analysis_id,snapshot,snapshot_sha256")
      .eq("id", record.itemId).eq("user_id", record.userId).eq("snapshot_sha256", record.snapshotHash).maybeSingle();
    if (error) return json({ error: "Evidence temporarily unavailable." }, 503);
    if (!data) return unavailable();
    const snapshot = publicShareProjection(data, record.userId, process.env.AYZO_EVIDENCE_LOCKER_KEY);
    if (!snapshot) return unavailable();
    // Recheck the capability after loading the record to narrow revocation races.
    if (!authenticateShareCode(parsed.body.code, await getEvidenceShare(code.itemId))) return unavailable();
    return json({ evidence: snapshot, expiresAt: new Date(record.expiresAt).toISOString() }, 200);
  } catch { return json({ error: "Evidence temporarily unavailable." }, 503); }
}
