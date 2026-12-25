import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

test(
  "analysis workspace blends smoothly from the hero background",
  () => {
    const css =
      fs.readFileSync(
        "src/components/AnalysisWorkspaceConcept.module.css",
        "utf8"
      );

    const page = fs.readFileSync("src/app/page.tsx", "utf8");
    const heroBackground = page.match(/<main className="[^"]*bg-\[(#[0-9a-f]{6})\]/i)?.[1];
    assert.equal(heroBackground, "#080f17");
    for (const selector of [".layout", ".rail"]) {
      const block = css.match(new RegExp(`\\${selector}\\s*\\{([^}]+)\\}`))?.[1];
      assert.ok(block, `Missing ${selector} styles`);
      assert.ok(block.includes("linear-gradient("));
      assert.ok(block.includes(`${heroBackground} 0,`));
    }

    assert.ok(
      css.includes(
        "#080f1d 132px"
      )
    );

    assert.ok(
      css.includes(
        "#0a1424 132px"
      )
    );

    assert.ok(
      css.includes(
        "linear-gradient("
      )
    );

    assert.equal(
      css.includes(
        "background: #080f1d;"
      ),
      false
    );

    assert.equal(
      css.includes(
        "background: #0a1424;"
      ),
      false
    );
  }
);

test(
  "workspace header keeps a stable content axis",
  () => {
    const css =
      fs.readFileSync(
        "src/components/AnalysisWorkspaceConcept.module.css",
        "utf8"
      );

    assert.ok(
      css.includes(
        "width: 100%;"
      )
    );

    assert.ok(
      css.includes(
        "margin: 0;"
      )
    );

    assert.ok(
      css.includes(
        "padding: 0;"
      )
    );
  }
);

test(
  "desktop workspace actions align with the primary title row",
  () => {
    const css =
      fs.readFileSync(
        "src/components/AnalysisWorkspaceConcept.module.css",
        "utf8"
      );

    assert.ok(
      css.includes(
        "margin-top: 25px;"
      )
    );

    assert.ok(
      css.includes(
        ".topActions {\n    margin-top: 0;"
      )
    );
  }
);
