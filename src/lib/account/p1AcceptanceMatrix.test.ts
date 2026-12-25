import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { NETWORKS } from "../networks/registry";
import { issueServerEvidenceReceipt, receiptSubject, verifyServerEvidenceReceipt, EVIDENCE_RECEIPT_TTL_MS } from "./serverEvidenceReceipt";
import { handleDataExportRequest } from "./dataExportRequest";
import { handleAdvancedReportRequest } from "./advancedReportRequest";
import { handlePdfEvidenceExport } from "./pdfEvidenceExport";
import { lockServerEvidence, lockerSnapshotHash, verifyLockerSnapshot } from "./evidenceLockerIntegrity";
import { PLANS, planHasFeature } from "../plans/registry";
import { GUEST_ANALYSIS_POLICY } from "../guestAnalysisPolicy";

// Public format-test vectors, not proof of active accounts or live provider coverage.
const fixtures: Record<string,string> = {
  solana:"11111111111111111111111111111111",
  bitcoin:"1BoatSLRHtKNngkdXEeobR76b53LETtpyT",
  dogecoin:"DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L",
  litecoin:"LKDxGDJq5fF4FohAB8zJH24mDDNHDNtqsE",
  sui:"0x1", aptos:"0x1", hedera:"0.0.42",
  ton:"0:"+"ab".repeat(32), hyperliquid:"0x"+"ab".repeat(20),
  stellar:"GDMQQNJM4UL7QIA66P7R2PZHMQINWZBM77BEBMHLFXD5JEUAHGJ7R4JZ",
  tron:"TJRabPrwbZy45sbavfcjinPJC18kjpRTv8",
  xrp:"rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh",
  cardano:"addr1vx2fxv2umyhttkxyxp8x0dlpdt3k6cwng5pxj3jhsydzers66hrl8",
  zcash:"t1RyCw14wRXrh3mp21uxgr9ynjem7cNUkMH",
  algorand:"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY5HFKQ",
  polkadot:"14RYaXRSqb9rPqMaAVp1UZW2czQ6dMNGMbvukwfifi6m8ZgZ",
  cosmos:"cosmos1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqnrql8a",
  injective:"inj17vytdwqczqz72j65saukplrktd4gyfme5agf6c",
};
const live = Object.values(NETWORKS).filter(n=>n.status==="live");
const now = Date.parse("2026-12-25T10:00:00Z");
const userId="fixture-owner", secret="12".repeat(32), lockerSecret="34".repeat(32);
const engineResult={ok:true,coverage:"partial",modules:{},findings:[],transactions:[],history:{transactions:[]}};
test("P1 acceptance fixture inventory matches every live registry entry",()=>{
  assert.equal(live.length,30);
  assert.equal(live.filter(n=>n.family!=="evm").length,Object.keys(fixtures).length);
  assert.ok(live.every(n=>n.family==="evm" || Object.prototype.hasOwnProperty.call(fixtures,n.id)));
});
for(const n of live){
  test("P1 local receipt/report/locker matrix: "+n.id,()=>{
    const address=n.family==="evm"?"0x"+"ab".repeat(20):fixtures[n.id];
    const subject=receiptSubject(n.id,address);
    assert.ok(subject,n.id);
    const receipt=issueServerEvidenceReceipt({userId,network:n.id,address,secret,now,engineResult});
    assert.ok(receipt,n.id);
    const context={receipt,userId,network:n.id,address:subject.address,secret,now};
    assert.ok(verifyServerEvidenceReceipt(context));
    assert.equal(verifyServerEvidenceReceipt({...context,userId:"different-account"}),null);
    assert.equal(verifyServerEvidenceReceipt({...context,now:now+EVIDENCE_RECEIPT_TTL_MS}),null);
    const body={network:n.id,subjectType:subject.subjectType,subjectValue:address,title:"Fixture",serverEvidenceReceipt:receipt};
    for(const planId of ["free","pro","advanced"] as const){
      const input={authenticated:true,planId,body,receiptContext:{userId,secret,now}};
      const report=handleAdvancedReportRequest(input);
      assert.equal(report.status,planId==="free"?403:200);
      for(const format of ["json","csv"] as const){
        const result=handleDataExportRequest({...input,body:{...body,format}});
        assert.equal(result.status,planId==="free"?403:200);
        if(result.status===200){
          assert.equal(result.body.export.integrity.provenance,"server-engine-snapshot");
          assert.equal(result.body.export.integrity.digest,createHash("sha256").update(result.body.export.content).digest("hex"));
        }
      }
    }
    const binding={userId,itemId:"fixture-item",savedAnalysisId:"fixture-analysis"};
    const sealed=lockServerEvidence({receipt,binding,network:n.id,subjectType:subject.subjectType,subjectValue:address,receiptSecret:secret,lockerSecret,now});
    assert.ok(sealed);
    assert.equal(verifyLockerSnapshot(sealed,lockerSnapshotHash(sealed),binding,lockerSecret),"server-authenticated");
    assert.notEqual(verifyLockerSnapshot(sealed,lockerSnapshotHash(sealed),{...binding,userId:"other"},lockerSecret),"server-authenticated");
  });
}
test("P1 PDF entitlements and existing commercial contract",async()=>{
  const address="0x"+"ab".repeat(20), network="ethereum";
  const receipt=issueServerEvidenceReceipt({userId,network,address,secret,now,engineResult});
  assert.ok(receipt);
  const body={network,subjectType:"entity",subjectValue:address,title:"Fixture",format:"pdf",serverEvidenceReceipt:receipt};
  for(const planId of ["free","pro","advanced"] as const){
    const result=await handlePdfEvidenceExport({authenticated:true,planId,body,receiptContext:{userId,secret,now}});
    assert.equal(result.status,planId==="free"?403:200);
    if("export" in result.body && result.body.export){
      const bytes=Buffer.from(result.body.export.content,"base64");
      assert.equal(bytes.subarray(0,5).toString(),"%PDF-");
      assert.equal(result.body.export.integrity.digest,createHash("sha256").update(bytes).digest("hex"));
    }
  }
  assert.equal(GUEST_ANALYSIS_POLICY.limit,1);
  assert.deepEqual([PLANS.free.analysisQuota.count,PLANS.pro.analysisQuota.count,PLANS.advanced.analysisQuota.count],[3,25,90]);
  assert.deepEqual([PLANS.pro.monthlyPriceUsd,PLANS.advanced.monthlyPriceUsd],[19,69]);
  assert.equal(planHasFeature("pro","evidenceLocker"),false);
  assert.equal(planHasFeature("advanced","evidenceLocker"),true);
});
