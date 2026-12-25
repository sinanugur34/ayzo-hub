import { createHash, createPrivateKey, createPublicKey, sign, verify, type KeyObject } from "node:crypto";

const DOMAIN = "ayzo-evidence-export-v1";
const HEX = /^[a-f0-9]{64}$/;
export type SignedExportManifest = {
  version: 1;
  algorithm: "Ed25519";
  keyId: string;
  filename: string;
  sha256: string;
  byteLength: number;
  provenance: "server-engine-snapshot";
  signature: string;
};
type ExportDescriptor = {
  filename: string;
  integrity: { digest: string; byteLength: number; provenance: string; algorithm: string };
};

function keyId(publicKey: KeyObject) {
  return createHash("sha256").update(publicKey.export({ type: "spki", format: "der" })).digest("hex");
}

function signingBytes(manifest: Omit<SignedExportManifest, "signature">) {
  return Buffer.from(JSON.stringify([DOMAIN, manifest.version, manifest.algorithm,
    manifest.keyId, manifest.filename, manifest.sha256, manifest.byteLength, manifest.provenance]), "utf8");
}

function validDescriptor(manifest: Omit<SignedExportManifest, "signature">) {
  return manifest.version === 1 && manifest.algorithm === "Ed25519" &&
    HEX.test(manifest.keyId) && HEX.test(manifest.sha256) &&
    /^[a-z0-9-]{1,180}\.(pdf|csv|json)$/.test(manifest.filename) &&
    Number.isSafeInteger(manifest.byteLength) && manifest.byteLength > 0 &&
    manifest.byteLength <= 4 * 1024 * 1024 && manifest.provenance === "server-engine-snapshot";
}

/** Called only on server-rendered exports after the receipt has been authenticated. */
export function signEvidenceExport(exported: ExportDescriptor, privateKeyPem: string | undefined): SignedExportManifest | null {
  if (!privateKeyPem || exported.integrity.provenance !== "server-engine-snapshot" ||
      exported.integrity.algorithm !== "SHA-256") return null;
  try {
    const key = createPrivateKey(privateKeyPem);
    if (key.asymmetricKeyType !== "ed25519") return null;
    const manifest = {
      version: 1 as const, algorithm: "Ed25519" as const, keyId: keyId(createPublicKey(key)),
      filename: exported.filename, sha256: exported.integrity.digest,
      byteLength: exported.integrity.byteLength, provenance: "server-engine-snapshot" as const,
    };
    if (!validDescriptor(manifest)) return null;
    return { ...manifest, signature: sign(null, signingBytes(manifest), key).toString("base64url") };
  } catch {
    return null;
  }
}

export function evidenceVerificationKey(privateKeyPem: string | undefined) {
  if (!privateKeyPem) return null;
  try {
    const privateKey = createPrivateKey(privateKeyPem);
    if (privateKey.asymmetricKeyType !== "ed25519") return null;
    const key = createPublicKey(privateKey);
    return { algorithm: "Ed25519", keyId: keyId(key), publicKeyPem: key.export({ type: "spki", format: "pem" }).toString() };
  } catch { return null; }
}

/** A trusted public key is obtained independently, not from the untrusted file. */
export function verifyEvidenceExport(bytes: Uint8Array, manifest: SignedExportManifest, trustedPublicKeyPem: string): boolean {
  try {
    if (!validDescriptor(manifest) || !/^[A-Za-z0-9_-]{86}$/.test(manifest.signature) ||
        bytes.byteLength !== manifest.byteLength ||
        createHash("sha256").update(bytes).digest("hex") !== manifest.sha256) return false;
    const key = createPublicKey(trustedPublicKeyPem);
    if (key.asymmetricKeyType !== "ed25519" || keyId(key) !== manifest.keyId) return false;
    const signature = Buffer.from(manifest.signature, "base64url");
    return signature.toString("base64url") === manifest.signature && verify(null, signingBytes(manifest), key, signature);
  } catch { return false; }
}
