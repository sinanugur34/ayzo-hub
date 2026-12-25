import {
  NextResponse,
} from "next/server";

import {
  getAuthenticatedAccountContext,
} from "@/lib/account/auth";

import {
  handleDataExportRequest,
} from "@/lib/account/dataExportRequest";

import { signEvidenceExport } from "@/lib/account/evidenceExportSignature";
import { reportAccessFailure } from "@/lib/account/reportAccess";
import { readJsonObjectBody } from "@/lib/requestBody";

import {
  getServerEntitlement,
} from "@/lib/billing/entitlement";

export const runtime = "nodejs";

export const dynamic =
  "force-dynamic";

function noStoreJson(
  body:
    unknown,
  status =
    200
) {
  return NextResponse.json(
    body,
    {
      status,

      headers: {
        "Cache-Control":
          "private, no-store",
      },
    }
  );
}

export async function POST(
  request:
    Request
) {
  const {
    userId,
  } =
    await getAuthenticatedAccountContext();

  if (!userId) return noStoreJson({ error: "Unauthorized" }, 401);
  const billing = await getServerEntitlement().catch(() => null);
  const denied = reportAccessFailure(userId, billing, "dataExport");
  if (denied || !billing) return noStoreJson({ error: denied?.error ?? "Subscription verification temporarily unavailable.", ...(denied && "code" in denied ? { code: denied.code } : {}) }, denied?.status ?? 503);
  const { entitlement } = billing;

  const parsed = await readJsonObjectBody(request, 524_288);
  if (!parsed.ok) {
    parsed.response.headers.set("Cache-Control", "private, no-store");
    return parsed.response;
  }
  const body = parsed.body;
  const receiptContext = { userId, secret: process.env.AYZO_EVIDENCE_RECEIPT_KEY };

  if (body && typeof body === "object" && body.format === "pdf") {
    try {
      const { handlePdfEvidenceExport } = await import("@/lib/account/pdfEvidenceExport");
      const result = await handlePdfEvidenceExport({
        authenticated: userId !== null,
        planId: entitlement.planId,
        body,
        receiptContext,
      });
      if (result.status === 200 && "export" in result.body && result.body.export) {
        const signature = signEvidenceExport(result.body.export, process.env.AYZO_EVIDENCE_SIGNING_PRIVATE_KEY);
        return noStoreJson({ ...result.body, signature }, result.status);
      }
      return noStoreJson(result.body, result.status);
    } catch {
      return noStoreJson({ error: "PDF generation is unavailable. Use CSV or JSON." }, 503);
    }
  }

  const result =
    handleDataExportRequest({
      authenticated:
        userId !== null,

      planId:
        entitlement.planId,

      body,
      receiptContext,
    });

  if (result.status === 200) {
    const signature = signEvidenceExport(result.body.export, process.env.AYZO_EVIDENCE_SIGNING_PRIVATE_KEY);
    return noStoreJson({ ...result.body, signature }, result.status);
  }
  return noStoreJson(result.body, result.status);
}
