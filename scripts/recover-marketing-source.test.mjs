import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFile, mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateManifest, verifyFile, recover } from "./recover-marketing-source.mjs";

const manifest = JSON.parse(await readFile(new URL("../docs/ai-visibility/marketing-source-inventory.json", import.meta.url), "utf8"));
test("exact deployment inventory separates source from generated functions", () => {
  assert.equal(validateManifest(manifest).fileCount, 136);
  assert.equal(manifest.excludedGeneratedFunctions.length, 2);
  assert.ok(manifest.files.some(f => f.path === "src/package-lock.json"));
  assert.ok(manifest.files.some(f => f.path === "src/vercel.json"));
  for (const path of ["src/../escape", "src/.git/config", "src/folder/../../secret", "src/dir\\file"]) {
    const mutated = structuredClone(manifest); mutated.files[0].path = path;
    assert.throws(() => validateManifest(mutated));
  }
});
test("base64 must decode to the exact deployment SHA-1", () => {
  const bytes = Buffer.from("example");
  const uid = createHash("sha1").update(bytes).digest("hex");
  assert.deepEqual(verifyFile(bytes.toString("base64"), uid), bytes);
  assert.throws(() => verifyFile("not base64", uid));
  assert.throws(() => verifyFile(Buffer.from("different").toString("base64"), uid));
});
test("failed source recovery does not publish a partial destination", async () => {
  const root = await mkdtemp(join(tmpdir(), "ayzo-source-test-"));
  try {
    await assert.rejects(recover(join(root, "recovery"), "fake-token", async (url) => {
      assert.equal(url.origin, "https://api.vercel.com");
      assert.equal(url.searchParams.get("slug"), "ayzo1");
      return { data: "YQ==" };
    }, manifest), /digest mismatch/);
    assert.deepEqual(await readdir(root), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});
