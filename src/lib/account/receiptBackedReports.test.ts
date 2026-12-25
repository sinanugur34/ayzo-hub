import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { issueServerEvidenceReceipt } from "./serverEvidenceReceipt";
import { handleAdvancedReportRequest } from "./advancedReportRequest";
import { handleDataExportRequest } from "./dataExportRequest";
import { handlePdfEvidenceExport } from "./pdfEvidenceExport";

const now = Date.parse("2026-12-24T12:00:00Z");
const userId = "account-a";
const secret = "ab".repeat(32);
const address = "0x" + "aB".repeat(20);
const receipt = issueServerEvidenceReceipt({
  now, userId, secret, network: "ethereum", address,
  engineResult: {
    coverage: "partial", assetKind: "wallet",
    moduleSummary: { total: 3, complete: 1, limited: 2 },
    modules: { walletRelationships: { status: "limited" } }, findings: [],
  },
});
assert.ok(receipt);
const body = {
  network: "ethereum", subjectType: "entity", subjectValue: address, title: "Client title",
  serverEvidenceReceipt: receipt,
  currentSnapshot: {
    version: 1, network: "ethereum", capturedAt: "2026-12-24T09:00:00Z",
    subjectKind: "wallet", coverage: "full", metrics: { moduleTotal: 999 },
    modules: {}, findings: [],
  },
};
const input = { authenticated: true, planId: "pro" as const, body,
  receiptContext: { userId, secret, now }, generatedAt: new Date(now).toISOString() };

test("receipt is authoritative over conflicting client data", () => {
  const result = handleAdvancedReportRequest(input);
  assert.equal(result.status, 200);
  if (result.status !== 200) throw Error("expected report");
  const report = result.body.report;
  assert.equal(report.provenance, "server-engine-snapshot");
  assert.equal(report.subject.value, address.toLowerCase());
  assert.equal(report.evidence.coverage, "partial");
  assert.equal(report.metrics.find(metric => metric.key === "moduleTotal")?.value, 3);
  assert.equal(report.title, "AYZO ethereum Address Analysis");
  assert.equal(report.evidence.capturedAt, new Date(now).toISOString());
});

test("CSV, JSON and PDF preserve receipt provenance and final byte integrity", async () => {
  for (const format of ["csv", "json"] as const) {
    const result = handleDataExportRequest({ ...input, body: { ...body, format } });
    assert.equal(result.status, 200);
    if (result.status !== 200) throw Error("expected export");
    const data = result.body.export;
    assert.equal(data.integrity.provenance, "server-engine-snapshot");
    assert.match(data.content, /server-engine-snapshot/);
    assert.doesNotMatch(data.content, /999/);
    assert.equal(data.integrity.digest, createHash("sha256").update(data.content).digest("hex"));
  }
  const result = await handlePdfEvidenceExport({ ...input, body: { ...body, format: "pdf" } });
  assert.equal(result.status, 200);
  if (!("export" in result.body) || !result.body.export) throw Error("expected PDF");
  const data = result.body.export;
  assert.equal(data.integrity.provenance, "server-engine-snapshot");
  assert.equal(data.integrity.digest, createHash("sha256").update(Buffer.from(data.content, "base64")).digest("hex"));
});

test("invalid or cross-account receipt never falls back to supplied client snapshot", async () => {
  for (const candidate of [
    { ...input, receiptContext: { userId: "account-b", secret, now } },
    { ...input, receiptContext: { userId, secret: undefined, now } },
    { ...input, receiptContext: { userId, secret, now: now + 86400000 } },
    { ...input, body: { ...body, subjectType: "wallet" } },
    { ...input, body: { ...body, subjectValue: "0x" + "c".repeat(40) } },
    { ...input, body: { ...body, serverEvidenceReceipt: null } },
  ]) {
    assert.equal(handleAdvancedReportRequest(candidate).status, 400);
    assert.equal(handleDataExportRequest({ ...candidate, body: { ...candidate.body, format: "csv" } }).status, 400);
    assert.equal((await handlePdfEvidenceExport({ ...candidate, body: { ...candidate.body, format: "pdf" } })).status, 400);
  }
});

test("legacy client data cannot claim server provenance; free access stays denied", () => {
  const { serverEvidenceReceipt: ignored, ...legacyBody } = body;
  assert.ok(ignored);
  const result = handleAdvancedReportRequest({ ...input, body: { ...legacyBody, provenance: "server-engine-snapshot" } });
  assert.equal(result.status, 200);
  if (result.status === 200) assert.equal(result.body.report.provenance, "client-submitted-snapshot");
  assert.equal(handleAdvancedReportRequest({ ...input, planId: "free" }).status, 403);
  assert.equal(handleDataExportRequest({ ...input, planId: "free", body: { ...body, format: "csv" } }).status, 403);
});
