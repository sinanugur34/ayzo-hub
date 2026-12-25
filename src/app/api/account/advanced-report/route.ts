import {
  NextResponse,
} from "next/server";

import {
  getAuthenticatedAccountContext,
} from "@/lib/account/auth";

import {
  handleAdvancedReportRequest,
} from "@/lib/account/advancedReportRequest";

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
          "no-store",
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

  const {
    entitlement,
  } =
    await getServerEntitlement();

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
