import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const historicalChanges =
  fs.readFileSync(
    "src/components/HistoricalChangesPanel.tsx",
    "utf8"
  );

const researchTools =
  fs.readFileSync(
    "src/components/AnalysisWorkspaceResearchTools.tsx",
    "utf8"
  );

test(
  "Evidence Change publishes bounded comparison state to the workspace",
  () => {
    assert.ok(
      historicalChanges.includes(
        '"ayzo:evidence-change-summary"'
      )
    );

    assert.ok(
      historicalChanges.includes(
        'publishEvidenceChangeSummary('
      )
    );

    assert.ok(
      historicalChanges.includes(
        '"ready",'
      )
    );

    assert.ok(
      historicalChanges.includes(
        "body.comparison.changeCount"
      )
    );
  }
);

test(
  "Research Tools surfaces Evidence Change without inventing evidence",
  () => {
    assert.ok(
      researchTools.includes(
        '"ayzo:evidence-change-summary"'
      )
    );

    assert.ok(
      researchTools.includes(
        "data-evidence-change-summary"
      )
    );

    assert.ok(
      researchTools.includes(
        '"Save baseline to track change"'
      )
    );

    assert.ok(
      researchTools.includes(
        '"No evidence change"'
      )
    );

    assert.ok(
      researchTools.includes(
        '"Pro · Evidence Change"'
      )
    );
  }
);

test(
  "Evidence Change uses automatic analysis-history language",
  () => {
    assert.ok(
      historicalChanges.includes(
        "EVIDENCE CHANGE"
      )
    );

    assert.ok(
      historicalChanges.includes(
        "Since your last analysis"
      )
    );

    assert.ok(
      historicalChanges.includes(
        "Tracking automatically"
      )
    );

    assert.equal(
      historicalChanges.includes(
        "Changes since previous analysis"
      ),
      false
    );
  }
);


test("failed historical comparisons are visible and do not imply no change", () => {
  assert.equal(historicalChanges.match(/publishEvidenceChangeSummary\("error"\)/g)?.length, 2);
  assert.ok(historicalChanges.includes("No comparison or absence of change has been established."));
  assert.ok(researchTools.includes('evidenceChange?.status === "error"'));
  assert.ok(researchTools.includes('"Historical evidence unavailable"'));
});
