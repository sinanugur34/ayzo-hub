import { readFileSync, statSync } from "node:fs";
import { verifyEvidenceExport, type SignedExportManifest } from "../src/lib/account/evidenceExportSignature";

const [file, manifestFile, trustedKeyFile] = process.argv.slice(2);
try {
  if (!file || !manifestFile || !trustedKeyFile) throw Error("Usage: tsx scripts/verify-evidence-export.ts <export> <signature.json> <trusted-public-key.pem>");
  if (statSync(file).size > 4 * 1024 * 1024 || statSync(manifestFile).size > 8192 || statSync(trustedKeyFile).size > 8192) throw Error("Input exceeds verification limits.");
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8")) as SignedExportManifest;
  if (!verifyEvidenceExport(readFileSync(file), manifest, readFileSync(trustedKeyFile, "utf8"))) throw Error("Signature or byte integrity verification failed.");
  console.log("Signature and exact file bytes match the supplied trusted public key. This does not establish blockchain truth.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Verification failed.");
  process.exitCode = 1;
}
