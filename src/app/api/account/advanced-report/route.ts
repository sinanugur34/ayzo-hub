import {
  NextResponse,
} from "next/server";

import {
  getAuthenticatedAccountContext,
} from "@/lib/account/auth";

import {
  handleAdvancedReportRequest,
} from "@/lib/account/advancedReportRequest";

import { reportAccessFailure } from "@/lib/account/reportAccess";
import { readJsonObjectBody } from "@/lib/requestBody";

import {
  getServerEntitlement,
} from "@/lib/billing/entitlement";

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
  const denied = reportAccessFailure(userId, billing, "advancedReports");
  if (denied || !billing) return noStoreJson({ error: denied?.error ?? "Subscription verification temporarily unavailable.", ...(denied && "code" in denied ? { code: denied.code } : {}) }, denied?.status ?? 503);
  const { entitlement } = billing;

  const parsed = await readJsonObjectBody(request, 524_288);
  if (!parsed.ok) {
    parsed.response.headers.set("Cache-Control", "private, no-store");
    return parsed.response;
  }
  const body = parsed.body;
  const receiptContext = { userId, secret: process.env.AYZO_EVIDENCE_RECEIPT_KEY };

  const result =
    handleAdvancedReportRequest({
      authenticated:
        userId !== null,

      planId:
        entitlement.planId,

      body,
      receiptContext,
    });

  return noStoreJson(
    result.body,
    result.status
  );
}
