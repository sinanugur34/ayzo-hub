import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { handlePdfEvidenceExport } from "../src/lib/account/pdfEvidenceExport";
import { issueServerEvidenceReceipt } from "../src/lib/account/serverEvidenceReceipt";
import { signEvidenceExport, evidenceVerificationKey, verifyEvidenceExport } from "../src/lib/account/evidenceExportSignature";

async function main(){
  const dir="/tmp/ayzo-p1-pdf";mkdirSync(dir,{recursive:true});
  const network="ethereum",subjectValue="0x"+"ab".repeat(20),userId="fixture-only",secret="12".repeat(32),now=Date.parse("2026-12-25T00:00:00Z");
  const body={network,subjectType:"entity",subjectValue,title:"AYZO Türkçe ŞİĞışğüöç",format:"pdf",currentSnapshot:{
    version:1,network,coverage:"partial",subjectKind:"wallet",capturedAt:new Date(now).toISOString(),
    metrics:{transactionCount:123},modules:{walletGraph:"limited"},
    findings:Array.from({length:40},(_,i)=>({id:"fixture-"+i,title:"Türkçe ŞİĞışğüöç "+ "bounded evidence ".repeat(12),category:"funding",confidence:"low",severity:null}))
  }};
  const plain=await handlePdfEvidenceExport({authenticated:true,planId:"pro",body,generatedAt:new Date(now).toISOString()});
  assert.equal(plain.status,200);
  if(!("export" in plain.body)||!plain.body.export)throw Error("missing export");
  const bytes=Buffer.from(plain.body.export.content,"base64");
  assert.equal(createHash("sha256").update(bytes).digest("hex"),plain.body.export.integrity.digest);
  writeFileSync(dir+"/report.pdf",bytes);
  const info=execFileSync("pdfinfo",[dir+"/report.pdf"],{encoding:"utf8"});
  const pages=Number(/^Pages:\s+(\d+)/m.exec(info)?.[1]);
  assert.ok(pages>1 && pages<=30);
  assert.match(info,/Page size:.*A4/);
  const extracted=execFileSync("pdftotext",["-layout",dir+"/report.pdf","-"],{encoding:"utf8"});
  assert.match(extracted,/ŞİĞışğüöç/);
  assert.match(extracted,/Client-submitted snapshot/);
  assert.match(extracted,/fixture-39/);
  execFileSync("pdftoppm",["-r","100","-png",dir+"/report.pdf",dir+"/page"]);
  const pngs=readdirSync(dir).filter(x=>/^page-.*\.png$/.test(x));
  assert.equal(pngs.length,pages);
  assert.ok(pngs.every(x=>statSync(dir+"/"+x).size>1000));
  // Actual signed PDF bytes, using a fresh ephemeral test-only key.
  const receipt=issueServerEvidenceReceipt({userId,network,address:subjectValue,secret,now,engineResult:{ok:true,coverage:"partial",modules:{},findings:[]}});
  assert.ok(receipt);
  const signed=await handlePdfEvidenceExport({authenticated:true,planId:"advanced",body:{...body,serverEvidenceReceipt:receipt},receiptContext:{userId,secret,now}});
  if(signed.status!==200||!("export" in signed.body)||!signed.body.export)throw Error("signed export missing");
  const pem=generateKeyPairSync("ed25519").privateKey.export({format:"pem",type:"pkcs8"}).toString();
  const manifest=signEvidenceExport(signed.body.export,pem),key=evidenceVerificationKey(pem);
  assert.ok(manifest&&key);
  const signedBytes=Buffer.from(signed.body.export.content,"base64");
  assert.ok(verifyEvidenceExport(signedBytes,manifest,key.publicKeyPem));
  assert.ok(!verifyEvidenceExport(Buffer.concat([signedBytes,Buffer.from("x")]),manifest,key.publicKeyPem));
  console.log("P1_PDF_RENDER_PASS "+JSON.stringify({pages,renderedPages:pngs.length,turkishText:true,detachedSignature:true,tamperRejected:true,scope:"automated local rendering; no manual visual review or production key"}));
}
void main().catch(error=>{console.error(error instanceof Error?error.message:"PDF acceptance failed");process.exitCode=1;});
