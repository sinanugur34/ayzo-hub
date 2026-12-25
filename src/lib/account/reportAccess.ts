import type { ServerEntitlementResult } from "../billing/entitlement";
import { planHasFeature } from "../plans/registry";

type AccessResult = Pick<ServerEntitlementResult, "userId" | "billingAvailable" | "entitlement">;

export function reportAccessFailure(userId: string | null, result: AccessResult | null, feature: "advancedReports" | "dataExport") {
  if (!userId || (result && result.userId !== userId)) return { status: 401, error: "Unauthorized" } as const;
  if (!result || !result.billingAvailable) return { status: 503, error: "Subscription verification temporarily unavailable." } as const;
  if (!planHasFeature(result.entitlement.planId, feature)) return { status: 403, error: "This feature requires AYZO Pro or Advanced.", code: "PLAN_REQUIRED" } as const;
  return null;
}
