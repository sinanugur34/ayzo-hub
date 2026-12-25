import { parseHistoricalSnapshot } from "./historicalChanges";
import { receiptSubject, verifyServerEvidenceReceipt } from "./serverEvidenceReceipt";

export type ReportProvenance = "client-submitted-snapshot" | "server-engine-snapshot";
export type ReportReceiptContext = { userId: string | null; secret: string | undefined; now?: number };

export function resolveReportEvidence(
  body: Record<string, unknown>,
  network: string,
  subjectType: string,
  subjectValue: string,
  context?: ReportReceiptContext
) {
  if (!Object.prototype.hasOwnProperty.call(body, "serverEvidenceReceipt")) {
    const snapshot = parseHistoricalSnapshot(body.currentSnapshot);
    return snapshot ? { snapshot, address: subjectValue, provenance: "client-submitted-snapshot" as const } : null;
  }

  // A supplied receipt is a request for authenticated provenance.
  // Never silently fall back to client data when verification fails.
  if (!context?.userId || receiptSubject(network, subjectValue)?.subjectType !== subjectType) return null;
  const verified = verifyServerEvidenceReceipt({
    receipt: body.serverEvidenceReceipt,
    userId: context.userId,
    network,
    address: subjectValue,
    secret: context.secret,
    now: context.now,
  });
  return verified ? { snapshot: verified.snapshot, address: verified.address, provenance: "server-engine-snapshot" as const } : null;
}
