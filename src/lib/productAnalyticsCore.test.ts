import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeProductEventPayload } from "./productAnalyticsCore";

test("sample investigation CTA telemetry is allowlisted and excludes subject data", () => {
  const result = sanitizeProductEventPayload({
    eventName: "sample_report_cta_clicked",
    sessionId: "123e4567-e89b-42d3-a456-426614174000",
    properties: { surface: "home", action: "scroll", address: "0xprivate" },
  });
  assert.deepEqual(result?.properties, { surface: "home", action: "scroll" });
});
