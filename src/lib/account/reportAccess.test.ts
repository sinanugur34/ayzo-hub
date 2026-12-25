import assert from "node:assert/strict";
import test from "node:test";
import { reportAccessFailure } from "./reportAccess";
import { FREE_ENTITLEMENT, resolveAccountEntitlement } from "../billing/entitlement-core";

const now = new Date("2026-12-25T12:00:00Z");
const paid = resolveAccountEntitlement([{
  plan_id: "pro", billing_interval: "monthly", status: "canceling",
  locked_price_usd_cents: 1900, current_period_end: "2027-01-01T12:00:00Z",
  cancel_at_period_end: true, founding_customer: true,
}], now);
const available = { userId: "owner", billingAvailable: true, entitlement: paid };

for (const feature of ["advancedReports", "dataExport"] as const) {
  test("P1 " + feature + " validates authenticated billing account", () => {
    assert.equal(reportAccessFailure(null, available, feature)?.status, 401);
    assert.equal(reportAccessFailure("other", available, feature)?.status, 401);
    assert.equal(reportAccessFailure("owner", null, feature)?.status, 503);
    assert.equal(reportAccessFailure("owner", { ...available, billingAvailable: false, entitlement: FREE_ENTITLEMENT }, feature)?.status, 503);
    assert.equal(reportAccessFailure("owner", { ...available, entitlement: FREE_ENTITLEMENT }, feature)?.status, 403);
    assert.equal(reportAccessFailure("owner", available, feature), null);
    assert.equal(reportAccessFailure("owner", { ...available, entitlement: { ...paid, planId: "advanced" } }, feature), null);
  });
}
