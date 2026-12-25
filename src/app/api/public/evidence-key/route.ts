import { evidenceVerificationKey } from "@/lib/account/evidenceExportSignature";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const key = evidenceVerificationKey(process.env.AYZO_EVIDENCE_SIGNING_PRIVATE_KEY);
  return Response.json(key ? { version: 1, ...key } : { error: "Evidence signing key unavailable." }, {
    status: key ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
