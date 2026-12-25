import { randomUUID } from "node:crypto";
import { lockerSnapshotHash, lockServerEvidence, verifyLockerSnapshot } from "@/lib/account/evidenceLockerIntegrity";
import { readJsonObjectBody } from "@/lib/requestBody";

import {
  NextResponse,
} from "next/server";

import {
  getAuthenticatedAccountContext,
} from "@/lib/account/auth";

import {
  canUseEvidenceLocker,
} from "@/lib/account/evidenceLockerAccess";

import {
  isEvidenceLockerUuid,
  parseEvidenceLockerCreateInput,
} from "@/lib/account/evidenceLocker";

export const dynamic =
  "force-dynamic";

function noStoreJson(
  body: unknown,
  status = 200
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

async function authorize() {
  const context =
    await getAuthenticatedAccountContext();

  if (!context.userId) {
    return {
      context,
      response:
        noStoreJson(
          {
            error:
              "Unauthorized",
          },
          401
        ),
    };
  }

  if (
    !(
      await canUseEvidenceLocker(
        context.userId
      )
    )
  ) {
    return {
      context,
      response:
        noStoreJson(
          {
            error:
              "Evidence Locker requires AYZO Advanced.",
            code:
              "PLAN_REQUIRED",
          },
          403
        ),
    };
  }

  return {
    context,
    response:
      null,
  };
}

export async function GET() {
  const {
    context,
    response,
  } =
    await authorize();

  if (response) {
    return response;
  }

  const {
    data,
    error,
  } =
    await context.supabase
      .from(
        "evidence_locker_items"
      )
      .select(`
        id,
        source_saved_analysis_id,
        snapshot,
        snapshot_sha256,
        locked_at
      `)
      .eq(
        "user_id",
        context.userId!
      )
      .order(
        "locked_at",
        {
          ascending:
            false,
        }
      )
      .limit(100);

  if (error) {
    return noStoreJson(
      {
        error:
          "Unable to load Evidence Locker.",
      },
      500
    );
  }

  return noStoreJson({
    items: (data ?? []).map(row => ({
      ...row,
      verification: verifyLockerSnapshot(row.snapshot, row.snapshot_sha256, {
        userId: context.userId!, itemId: row.id, savedAnalysisId: row.source_saved_analysis_id,
      }, process.env.AYZO_EVIDENCE_LOCKER_KEY),
    })),
  });
}

export async function POST(
  request: Request
) {
  const {
    context,
    response,
  } =
    await authorize();

  if (response) {
    return response;
  }

  const parsed = await readJsonObjectBody(request, 96 * 1024);
  if (!parsed.ok) {
    parsed.response.headers.set("Cache-Control", "private, no-store");
    return parsed.response;
  }
  const body = parsed.body;

  const input =
    parseEvidenceLockerCreateInput(
      body
    );

  if (!input) {
    return noStoreJson(
      {
        error:
          "Invalid saved analysis.",
      },
      400
    );
  }

  const {
    data: analysis,
    error: analysisError,
  } =
    await context.supabase
      .from(
        "saved_analyses"
      )
      .select(`
        id,
        network,
        subject_type,
        subject_value,
        title,
        notes,
        source_analysis_id,
        analysis_payload,
        created_at,
        updated_at
      `)
      .eq(
        "id",
        input.savedAnalysisId
      )
      .eq(
        "user_id",
        context.userId!
      )
      .maybeSingle();

  if (analysisError) {
    return noStoreJson(
      {
        error:
          "Unable to load saved analysis.",
      },
      500
    );
  }

  if (!analysis) {
    return noStoreJson(
      {
        error:
          "Saved analysis not found.",
      },
      404
    );
  }

  const legacySnapshot = {
    version:
      1,
    sourceSavedAnalysisId:
      analysis.id,
    capturedAt:
      new Date().toISOString(),
    analysis: {
      network:
        analysis.network,
      subjectType:
        analysis.subject_type,
      subjectValue:
        analysis.subject_value,
      title:
        analysis.title,
      notes:
        analysis.notes,
      sourceAnalysisId:
        analysis.source_analysis_id,
      createdAt:
        analysis.created_at,
      updatedAt:
        analysis.updated_at,
      payload:
        analysis.analysis_payload,
    },
  };

  const itemId = randomUUID();
  const binding = { userId: context.userId!, itemId, savedAnalysisId: analysis.id };
  const requestedReceipt = Object.prototype.hasOwnProperty.call(body, "serverEvidenceReceipt");
  let snapshot: unknown = legacySnapshot;
  if (requestedReceipt) {
    const sealed = lockServerEvidence({
      receipt: body.serverEvidenceReceipt,
      binding,
      network: analysis.network,
      subjectType: analysis.subject_type,
      subjectValue: analysis.subject_value,
      receiptSecret: process.env.AYZO_EVIDENCE_RECEIPT_KEY,
      lockerSecret: process.env.AYZO_EVIDENCE_LOCKER_KEY,
    });
    if (!sealed) return noStoreJson({ error: "Server evidence receipt is invalid, expired or unavailable. No evidence was locked." }, 400);
    snapshot = sealed;
  }
  const snapshotSha256 = lockerSnapshotHash(snapshot);

  const {
    data,
    error,
  } =
    await context.supabase
      .from(
        "evidence_locker_items"
      )
      .insert({
        id: itemId,
        user_id:
          context.userId!,
        source_saved_analysis_id:
          analysis.id,
        snapshot,
        snapshot_sha256:
          snapshotSha256,
      })
      .select(`
        id,
        source_saved_analysis_id,
        snapshot,
        snapshot_sha256,
        locked_at
      `)
      .single();

  if (error) {
    if (
      error.code ===
      "23505"
    ) {
      return noStoreJson(
        {
          error:
            "This saved analysis is already locked.",
          code:
            "ALREADY_LOCKED",
        },
        409
      );
    }

    return noStoreJson(
      {
        error:
          "Unable to lock evidence.",
      },
      500
    );
  }

  return noStoreJson(
    {
      item: {
        ...data,
        verification: verifyLockerSnapshot(data.snapshot, data.snapshot_sha256, binding, process.env.AYZO_EVIDENCE_LOCKER_KEY),
      },
    },
    201
  );
}

export async function DELETE(
  request: Request
) {
  const itemId =
    new URL(
      request.url
    ).searchParams.get(
      "itemId"
    );

  if (
    !isEvidenceLockerUuid(
      itemId
    )
  ) {
    return noStoreJson(
      {
        error:
          "Invalid locker item.",
      },
      400
    );
  }

  const {
    context,
    response,
  } =
    await authorize();

  if (response) {
    return response;
  }

  const {
    data,
    error,
  } =
    await context.supabase
      .from(
        "evidence_locker_items"
      )
      .delete()
      .eq(
        "id",
        itemId
      )
      .eq(
        "user_id",
        context.userId!
      )
      .select(
        "id"
      )
      .maybeSingle();

  if (error) {
    return noStoreJson(
      {
        error:
          "Unable to remove locked evidence.",
      },
      500
    );
  }

  if (!data) {
    return noStoreJson(
      {
        error:
          "Locker item not found.",
      },
      404
    );
  }

  return noStoreJson({
    deleted:
      true,
  });
}
