import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAdvancedReport,
} from "./advancedReport";

import {
  buildDataExport,
} from "./dataExport";

import type {
  HistoricalSnapshotV1,
} from "./historicalSnapshot";

const snapshot:
  HistoricalSnapshotV1 = {
  version:
    1,

  capturedAt:
    "2026-09-14T08:00:00.000Z",

  network:
    "ethereum",

  coverage:
    "partial",

  subjectKind:
    "wallet",

  metrics: {
    moduleTotal:
      3,

    moduleComplete:
      2,

    moduleLimited:
      1,
  },

  modules: {
    walletGraph:
      "complete",

    marketFlowIntelligence:
      "limited",
  },

  findings: [
    {
      id:
        "finding-1",

      category:
        "market-flow",

      severity:
        "informational",

      confidence:
        "high",

      title:
        '=HYPERLINK("https://example.com")',
    },
  ],
};

const report =
  buildAdvancedReport({
    title:
      "Ethereum Wallet Analysis",

    subjectType:
      "wallet",

    subjectValue:
      "0x1111111111111111111111111111111111111111",

    snapshot,

    generatedAt:
      "2026-09-14T09:00:00.000Z",
  });

test(
  "builds deterministic JSON export",
  () => {
    const first =
      buildDataExport(
        report,
        "json"
      );

    const second =
      buildDataExport(
        report,
        "json"
      );

    assert.deepEqual(
      first,
      second
    );

    assert.equal(
      first.contentType,
      "application/json; charset=utf-8"
    );

    assert.equal(
      first.filename,
      "ayzo-ethereum-wallet-0x111111111111111111111111111111-2026-09-14.json"
    );

    const parsed =
      JSON.parse(
        first.content
      );

    assert.equal(
      parsed.schemaVersion,
      1
    );

    assert.equal(
      parsed.exportType,
      "ayzo-advanced-report"
    );

    assert.equal(
      parsed.report.subject.network,
      "ethereum"
    );
  }
);

test(
  "builds deterministic CSV export with stable headers",
  () => {
    const result =
      buildDataExport(
        report,
        "csv"
      );

    const lines =
      result.content
        .trimEnd()
        .split("\n");

    assert.equal(
      lines[0],
      "section,key,label,value,status,category,severity,confidence,title"
    );

    assert.equal(
      result.contentType,
      "text/csv; charset=utf-8"
    );

    assert.equal(
      result.filename,
      "ayzo-ethereum-wallet-0x111111111111111111111111111111-2026-09-14.csv"
    );

    assert.match(
      result.content,
      /executive-summary/
    );

    assert.match(
      result.content,
      /marketFlowIntelligence/
    );
  }
);

test(
  "neutralizes spreadsheet formula injection in CSV strings",
  () => {
    const result =
      buildDataExport(
        report,
        "csv"
      );

    assert.match(
      result.content,
      /'=HYPERLINK/
    );

    assert.doesNotMatch(
      result.content,
      /,"=HYPERLINK/
    );
  }
);


test("export integrity hashes exact downloaded UTF-8 bytes, not an inferred report", () => {
  const unicodeReport = { ...report, title: "AYZO — Türkçe kanıt" };
  for (const format of ["json", "csv"] as const) {
    const result = buildDataExport(unicodeReport, format);
    assert.equal(result.integrity.algorithm, "SHA-256");
    assert.equal(result.integrity.encoding, "hex");
    assert.equal(result.integrity.scope, "export-utf8-bytes");
    assert.equal(result.integrity.provenance, "client-submitted-snapshot");
    assert.equal(result.integrity.byteLength, Buffer.byteLength(result.content, "utf8"));
    assert.equal(result.integrity.digest, createHash("sha256").update(result.content, "utf8").digest("hex"));
    assert.notEqual(result.integrity.digest, createHash("sha256").update(result.content + " ", "utf8").digest("hex"));
    assert.notEqual(result.integrity.digest, buildDataExport({ ...unicodeReport, title: "Modified" }, format).integrity.digest);
  }
});

test("CSV protects formula-like text even after leading whitespace or full-width characters", () => {
  for (const title of [" =1+1", "\t=1+1", "\n+1", "＠SUM(1)", "＋1", "－1"]) {
    const result = buildDataExport({ ...report, title }, "csv");
    assert.ok(result.content.includes("'" + title));
  }
});

test("reports disclose unverified input provenance and the limits of a checksum", () => {
  assert.ok(report.methodology.some(line => line.includes("client-submitted") && line.includes("does not independently authenticate")));
  assert.ok(report.limitations.some(line => line.includes("not authenticity")));
});
