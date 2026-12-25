import assert from "node:assert/strict";
import test from "node:test";
import { createHash, generateKeyPairSync } from "node:crypto";
import { signEvidenceExport, verifyEvidenceExport, evidenceVerificationKey } from "./evidenceExportSignature";

const pair = generateKeyPairSync("ed25519");
const pem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const other = generateKeyPairSync("ed25519");
const otherPem = other.publicKey.export({ type: "spki", format: "pem" }).toString();
const bytes = Buffer.from("AYZO — Türkçe\n", "utf8");
const exported = { filename: "ayzo-ethereum-entity-test.json", integrity: {
  algorithm: "SHA-256", digest: createHash("sha256").update(bytes).digest("hex"), byteLength: bytes.length,
  provenance: "server-engine-snapshot",
} };

test("detached signature verifies exact bytes against independently trusted public key", () => {
  const manifest = signEvidenceExport(exported, pem);
  const key = evidenceVerificationKey(pem);
  assert.ok(manifest && key);
  assert.equal(manifest.keyId, key.keyId);
  assert.ok(verifyEvidenceExport(bytes, manifest, key.publicKeyPem));
  assert.ok(!key.publicKeyPem.includes("PRIVATE KEY"));
  assert.equal(verifyEvidenceExport(bytes, manifest, otherPem), false);
  assert.equal(verifyEvidenceExport(Buffer.concat([bytes, Buffer.from(" ")]), manifest, key.publicKeyPem), false);
  assert.equal(verifyEvidenceExport(bytes, { ...manifest, filename: "different.json" }, key.publicKeyPem), false);
  assert.equal(verifyEvidenceExport(bytes, { ...manifest, signature: "A".repeat(86) }, key.publicKeyPem), false);
});

test("never sign client-submitted data or silently accept missing or wrong key types", () => {
  assert.equal(signEvidenceExport({ ...exported, integrity: { ...exported.integrity, provenance: "client-submitted-snapshot" } }, pem), null);
  assert.equal(signEvidenceExport(exported, undefined), null);
  assert.equal(signEvidenceExport(exported, "invalid"), null);
  assert.equal(evidenceVerificationKey(undefined), null);
  const ec = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  assert.equal(signEvidenceExport(exported, ec.privateKey.export({ type: "pkcs8", format: "pem" }).toString()), null);
});
