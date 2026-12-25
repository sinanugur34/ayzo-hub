import assert from "node:assert/strict";
import test from "node:test";

import { GET, OPTIONS } from "./route";
import { NETWORKS } from "@/lib/networks/registry";
import { PLANS } from "@/lib/plans/registry";
import { GUEST_ANALYSIS_POLICY } from "@/lib/guestAnalysisPolicy";

test("public plans returns the actual live registry and excludes development networks", async () => {
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");

  const body = await response.json();
  const expected = Object.values(NETWORKS)
    .filter(network => network.status === "live")
    .map(({ id, name, family, capabilities }) => ({ id, name, family, capabilities }));

  assert.equal(body.version, 1);
  assert.deepEqual(body.liveNetworks, expected);
  assert.equal(body.liveNetworkCount, expected.length);
  assert.equal(body.liveNetworkCount, 30);
  assert.equal(new Set(body.liveNetworks.map((network: { id: string }) => network.id)).size, 30);
  assert.ok(!body.liveNetworks.some((network: { id: string }) => network.id === "near"));
});

test("public plans preserves guest, account quotas, and paid plan pricing", async () => {
  const body = await (await GET()).json();
  assert.deepEqual(body.plans, PLANS);
  assert.deepEqual(body.guestAccess, {
    accountRequired: false,
    analysisQuota: {
      period: GUEST_ANALYSIS_POLICY.period,
      count: 1,
    },
    freeAccountUpgrade: {
      plan: "free",
      count: 3,
      perNetworkCount: 2,
    },
  });
  assert.equal(body.plans.pro.analysisQuota.count, 25);
  assert.equal(body.plans.advanced.analysisQuota.count, 90);
  assert.equal(body.plans.pro.monthlyPriceUsd, 19);
  assert.equal(body.plans.advanced.monthlyPriceUsd, 69);
});

test("public catalog supports a read-only cross-origin preflight", async () => {
  const response = await OPTIONS();
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "*");
  assert.equal(response.headers.get("access-control-allow-methods"), "GET, OPTIONS");
  assert.equal(await response.text(), "");
});
