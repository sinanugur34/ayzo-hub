import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, mkdir, mkdtemp, writeFile, rename, rm, lstat } from "node:fs/promises";
import { resolve, dirname, basename, sep } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.vercel.com";
const MANIFEST_URL = new URL("../docs/ai-visibility/marketing-source-inventory.json", import.meta.url);
const EXPECTED_DEPLOYMENT = "dpl_3jZx4d3FkHJ3AdpS7jKmk8mDa211";
const EXPECTED_TEAM = "ayzo1";
const MAX_FILE_BYTES = 32 * 1024 * 1024;

export function validateManifest(manifest) {
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.deploymentId, EXPECTED_DEPLOYMENT);
  assert.equal(manifest.teamSlug, EXPECTED_TEAM);
  assert.equal(manifest.sourceRoot, "src");
  assert.equal(manifest.fileCount, 136);
  assert.equal(manifest.files.length, manifest.fileCount);
  const names = new Set();
  for (const file of manifest.files) {
    assert.equal(typeof file.path, "string");
    assert.ok(file.path.startsWith("src/"));
    assert.ok(file.path.split("/").every(part => part && part !== "." && part !== ".." && !part.includes("\\") && !/[\x00-\x1f\x7f:]/.test(part)));
    assert.ok(/^[a-f0-9]{40}$/.test(file.uid));
    const relative = file.path.slice(4);
    assert.ok(!relative.split("/").some(part => part.toLowerCase() === ".git"));
    assert.ok(!names.has(relative.toLowerCase()), "duplicate or case-colliding path");
    names.add(relative.toLowerCase());
  }
  return manifest;
}

export function verifyFile(data, uid) {
  assert.equal(typeof data, "string");
  assert.ok(data.length <= Math.ceil(MAX_FILE_BYTES / 3) * 4 + 4, "file exceeds recovery cap");
  assert.ok(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data), "invalid base64");
  const bytes = Buffer.from(data, "base64");
  assert.equal(bytes.toString("base64"), data);
  assert.equal(createHash("sha1").update(bytes).digest("hex"), uid, "source byte digest mismatch");
  return bytes;
}

async function getJson(url, token) {
  assert.equal(url.origin, API);
  const response = await fetch(url, { method: "GET", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
  if (!response.ok) throw new Error("Vercel read-only API returned HTTP " + response.status);
  return response.json();
}

export async function recover(destination, token, fetchJson = getJson, inputManifest) {
  assert.ok(typeof token === "string" && token.trim() && !/\s/.test(token), "Set a scoped VERCEL_TOKEN in your local environment");
  const manifest = validateManifest(inputManifest ?? JSON.parse(await readFile(MANIFEST_URL, "utf8")));
  const final = resolve(destination);
  assert.ok(basename(final) && final !== resolve("."), "Use a new dedicated recovery directory");
  try { await lstat(final); throw new Error("Destination already exists; refusing to overwrite"); }
  catch (e) { if (e?.code !== "ENOENT") throw e; }
  await mkdir(dirname(final), { recursive: true });
  const temp = await mkdtemp(resolve(dirname(final), ".ayzo-recovery-"));
  try {
    for (const file of manifest.files) {
      const url = new URL("/v8/deployments/" + manifest.deploymentId + "/files/" + file.uid, API);
      url.searchParams.set("slug", manifest.teamSlug);
      const reply = await fetchJson(url, token);
      const data = typeof reply === "string" ? reply : reply?.data;
      const bytes = verifyFile(data, file.uid);
      const local = resolve(temp, file.path.slice(4));
      assert.ok(local.startsWith(temp + sep));
      await mkdir(dirname(local), { recursive: true });
      await writeFile(local, bytes, { flag: "wx", mode: 0o600 });
    }
    try { await lstat(final); throw new Error("Destination appeared during recovery"); }
    catch (e) { if (e?.code !== "ENOENT") throw e; }
    await rename(temp, final);
    console.log("Recovered and digest-verified " + manifest.files.length + " source files to " + final);
    console.log("Review files for secrets, restore intended executable modes, review deployment settings and separately build/test a preview. No Git, deployment, DNS or settings writes performed.");
  } catch (e) {
    await rm(temp, { recursive: true, force: true });
    throw e;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.length !== 3) {
    console.error("Usage: node scripts/recover-marketing-source.mjs NEW_LOCAL_DIRECTORY");
    process.exitCode = 1;
  } else {
    try { await recover(process.argv[2], process.env.VERCEL_TOKEN); }
    catch (error) { console.error("Recovery stopped:", error instanceof Error ? error.message : "unknown error"); process.exitCode = 1; }
  }
}
