import { createHash } from "node:crypto";
import pdfmake from "pdfmake";
import roboto from "pdfmake/fonts/Roboto";
import { handleAdvancedReportRequest } from "./advancedReportRequest";
import { planHasFeature } from "../plans/registry";
import type { PlanId } from "../plans/types";
import type { ReportReceiptContext } from "./reportEvidenceInput";
import type { AdvancedReportV1 } from "./advancedReport";
import { buildDataExport } from "./dataExport";

pdfmake.addFonts(roboto);
// Rendering accepts only plain text and bundled fonts; no external resources.
pdfmake.setUrlAccessPolicy(() => false);

const MAX_REPORT_BYTES = 64 * 1024;
const MAX_PDF_BYTES = 4 * 1024 * 1024;

// Roboto supports Latin (including Turkish). Other characters are represented
// explicitly instead of silently rendering missing glyphs or bidi controls.
function display(value: string | number | null): string {
  if (value === null) return "Not available";
  return Array.from(String(value), c => {
    const cp = c.codePointAt(0)!;
    return cp >= 32 && cp <= 126 || cp >= 160 && cp <= 383 ||
      cp === 0x2013 || cp === 0x2014
      ? c
      : `[U+${cp.toString(16).toUpperCase()}]`;
  }).join("");
}

export async function renderEvidencePdf(report: AdvancedReportV1): Promise<Buffer> {
  if (Buffer.byteLength(JSON.stringify(report), "utf8") > MAX_REPORT_BYTES) {
    throw new Error("Report exceeds PDF size limit.");
  }
  const provenanceLabel = report.provenance === "server-engine-snapshot" ? "Server-authenticated snapshot" : "Client-submitted snapshot";
  const section = (text: string) => ({ text, style: "section" });
  const line = (label: string, value: string | number | null) => ({
    text: [{ text: display(label) + ": ", bold: true }, display(value)],
    margin: [0, 0, 0, 4],
  });
  const definition = {
    pageSize: "A4",
    pageMargins: [42, 50, 42, 50],
    defaultStyle: { font: "Roboto", fontSize: 10, color: "#273449", lineHeight: 1.18 },
    styles: {
      title: { fontSize: 21, bold: true, color: "#18243a", margin: [0, 0, 0, 12] },
      section: { fontSize: 13, bold: true, color: "#155e75", margin: [0, 14, 0, 6] },
    },
    header: { text: "AYZO   /   EVIDENCE REPORT", color: "#64748b", fontSize: 9, margin: [42, 20, 42, 0] },
    footer: (page: number, pages: number) => ({
      text: `${provenanceLabel} | No embedded PDF signature     ${page} / ${pages}`,
      fontSize: 8, color: "#64748b", margin: [42, 14, 42, 0],
    }),
    info: { title: "AYZO Evidence Report", subject: provenanceLabel },
    content: [
      { text: display(report.title), style: "title" },
      { text: provenanceLabel + ". This is not independently authenticated blockchain evidence.", bold: true, color: "#89501d", margin: [0, 0, 0, 12] },
      section("Subject and coverage"),
      line("Network", report.subject.network),
      line("Subject type", report.subject.type),
      line("Subject", report.subject.value),
      line("Snapshot kind", report.subject.snapshotKind),
      line("Generated at", report.generatedAt),
      line("Reported capture time", report.evidence.capturedAt),
      line("Recorded coverage", report.evidence.coverage),
      section("Executive summary"),
      ...report.executiveSummary.map(text => ({ text: display(text) })),
      section("Metrics"),
      ...report.metrics.map(metric => line(metric.label + " (" + metric.key + ")", metric.value)),
      section("Module status"),
      ...report.modules.map(module => line(module.id, module.status)),
      section("Findings"),
      ...report.findings.map(finding => ({
        text: [finding.id, finding.category, finding.severity, finding.confidence, finding.title].map(display).join(" | "),
        margin: [0, 0, 0, 6],
      })),
      section("Methodology"),
      ...report.methodology.map(text => ({ text: display(text), margin: [0, 0, 0, 5] })),
      section("Limitations"),
      ...report.limitations.map(text => ({ text: display(text), margin: [0, 0, 0, 5] })),
      { text: "Characters outside the supported display range are written as [U+HEX]. Retain the original JSON for machine-readable values. A detached SHA-256 checksum verifies bytes only, not authorship or truth.", fontSize: 9, color: "#64748b", margin: [0, 12, 0, 0] },
    ],
  };
  const bytes = await pdfmake.createPdf(definition).getBuffer();
  if (bytes.length > MAX_PDF_BYTES) throw new Error("PDF exceeds output size limit.");
  return bytes;
}

export async function handlePdfEvidenceExport(input: {
  authenticated: boolean;
  planId: PlanId;
  body: unknown;
  generatedAt?: string;
  receiptContext?: ReportReceiptContext;
}) {
  if (!input.authenticated) return { status: 401, body: { error: "Unauthorized" } };
  if (!planHasFeature(input.planId, "dataExport")) {
    return { status: 403, body: { error: "Data Export requires AYZO Pro or Advanced.", code: "PLAN_REQUIRED" } };
  }
  const result = handleAdvancedReportRequest(input);
  if (result.status !== 200) return result;
  const report = result.body.report;
  if (Buffer.byteLength(JSON.stringify(report), "utf8") > MAX_REPORT_BYTES) {
    return { status: 413, body: { error: "Report exceeds PDF size limit. Use CSV or JSON." } };
  }
  try {
    const bytes = await renderEvidencePdf(report);
    const filename = buildDataExport(report, "json").filename.replace(/\.json$/, ".pdf");
    return {
      status: 200,
      body: { ok: true, export: {
        version: 1,
        format: "pdf",
        filename,
        contentType: "application/pdf",
        content: bytes.toString("base64"),
        integrity: {
          algorithm: "SHA-256",
          encoding: "hex",
          digest: createHash("sha256").update(bytes).digest("hex"),
          byteLength: bytes.length,
          scope: "export-pdf-bytes",
          provenance: report.provenance,
        },
      } },
    };
  } catch {
    return { status: 503, body: { error: "PDF generation is unavailable. Use CSV or JSON." } };
  }
}
