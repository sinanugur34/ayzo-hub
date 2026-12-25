import { getAuthenticatedAccountContext } from "@/lib/account/auth";
import { getServerEntitlement } from "@/lib/billing/entitlement";
import { reportAccessFailure } from "@/lib/account/reportAccess";
import { readJsonObjectBody } from "@/lib/requestBody";
import { verifyServerEvidenceReceipt } from "@/lib/account/serverEvidenceReceipt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(body: unknown, status: number) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const { userId } = await getAuthenticatedAccountContext();
  if (!userId) return json({ error: "Unauthorized" }, 401);
  const billing = await getServerEntitlement().catch(() => null);
  const denied = reportAccessFailure(userId, billing, "advancedReports");
  if (denied) return json({ error: denied.error }, denied.status);
  const secret = process.env.AYZO_EVIDENCE_RECEIPT_KEY;
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) {
    return json({ error: "Evidence receipt verification unavailable." }, 503);
  }
  const parsed = await readJsonObjectBody(request, 96 * 1024);
  if (!parsed.ok) {
    parsed.response.headers.set("Cache-Control", "private, no-store");
    return parsed.response;
  }
  const { network, address, receipt } = parsed.body;
  if (typeof network !== "string" || typeof address !== "string") {
    return json({ error: "Invalid receipt request." }, 400);
  }
  const verified = verifyServerEvidenceReceipt({ userId, network, address, receipt, secret });
  if (!verified) return json({ error: "Receipt invalid, expired or unavailable for this account and subject." }, 400);
  return json({
    ok: true,
    provenance: "server-engine-snapshot",
    verification: "account-bound-hmac",
    network: verified.network,
    address: verified.address,
    issuedAt: new Date(verified.issuedAt).toISOString(),
    expiresAt: new Date(verified.expiresAt).toISOString(),
    snapshot: verified.snapshot,
    limitation: "Authenticates the bounded snapshot issued by this service, not independent blockchain truth or a publicly verifiable signature.",
  }, 200);
}
