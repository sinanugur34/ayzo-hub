import assert from "node:assert/strict";
import test from "node:test";
import { buildCoverageEvidence } from "./coverageEvidence";
import { GET } from "../app/api/public/plans/route";

test("coverage dataset is derived from the exact live public registry", async () => {
  const catalog = await (await GET()).json();
  const report = buildCoverageEvidence();
  assert.equal(report.liveNetworkCount, catalog.liveNetworkCount);
  assert.deepEqual(report.networks, catalog.liveNetworks);
  assert.equal(new Set(report.networks.map(network => network.id)).size, report.liveNetworkCount);
  for (const capability of report.capabilities) {
    const expected = report.networks.filter(network => network.capabilities.includes(capability.id)).map(network => network.id);
    assert.deepEqual(capability.networkIds, expected);
    assert.equal(capability.networkCount, expected.length);
  }
  assert.match(report.scope, /not measured blockchain activity/);
});
