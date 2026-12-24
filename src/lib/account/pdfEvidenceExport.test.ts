import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { handlePdfEvidenceExport } from "./pdfEvidenceExport";

const body = {
  network: "ethereum", subjectType: "wallet",
  subjectValue: "0x1111111111111111111111111111111111111111",
  title: "AYZO — Türkçe kanıt, ŞİĞışğüöç",
  format: "pdf",
  currentSnapshot: {
    version: 1, capturedAt: "2026-12-24T12:00:00.000Z",
    network: "ethereum", coverage: "partial", subjectKind: "wallet",
    metrics: { transactionCount: 12 }, modules: { walletGraph: "limited" },
    findings: Array.from({ length: 50 }, (_, i) => ({
      id: "f-" + i, category: "funding", confidence: "low", severity: null,
      title: "Bounded evidence " + "example ".repeat(24),
    })),
  },
};
const generatedAt = "2026-12-24T13:00:00.000Z";

test("PDF renderer enforces authentication and existing paid plan gate", async () => {
  assert.equal((await handlePdfEvidenceExport({ authenticated: false, planId: "pro", body })).status, 401);
  assert.equal((await handlePdfEvidenceExport({ authenticated: true, planId: "free", body })).status, 403);
  assert.equal((await handlePdfEvidenceExport({ authenticated: true, planId: "pro", body: { ...body, network: "base" } })).status, 400);
});

test("paid PDF output contains actual PDF bytes and hashes the decoded binary", async () => {
  const result = await handlePdfEvidenceExport({ authenticated: true, planId: "pro", body, generatedAt });
  assert.equal(result.status, 200);
  if (!("export" in result.body) || !result.body.export) throw new Error("Missing PDF export");
  const exported = result.body.export;
  const bytes = Buffer.from(exported.content, "base64");
  assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
  assert.match(bytes.subarray(-32).toString(), /%%EOF/);
  assert.equal(exported.contentType, "application/pdf");
  assert.match(exported.filename, /\.pdf$/);
  assert.equal(exported.integrity.byteLength, bytes.length);
  assert.equal(exported.integrity.scope, "export-pdf-bytes");
  assert.equal(exported.integrity.digest, createHash("sha256").update(bytes).digest("hex"));
  assert.notEqual(exported.integrity.digest, createHash("sha256").update(exported.content).digest("hex"));
});

test("oversize PDF reports are rejected before rendering", async () => {
  const result = await handlePdfEvidenceExport({ authenticated: true, planId: "advanced", body: {
    ...body, currentSnapshot: { ...body.currentSnapshot, metrics: { tokenSupplyRaw: "1".repeat(70_000) } },
  } });
  assert.equal(result.status, 413);
});
