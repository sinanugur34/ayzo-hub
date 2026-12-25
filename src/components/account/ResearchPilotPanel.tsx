"use client";

import { useState } from "react";

const BRIDGE_NETWORKS = ["solana", "ethereum", "bnb", "polygon", "avalanche", "arbitrum", "optimism", "base", "linea", "monad"];
const OFAC_NETWORKS = ["bitcoin", "ethereum", "litecoin", "xrp"];

export default function ResearchPilotPanel() {
  const [mode, setMode] = useState<"bridge" | "ofac">("bridge");
  const [network, setNetwork] = useState("ethereum");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  async function run() {
    if (busy || !subject.trim()) return;
    if (mode === "bridge" && !window.confirm("This transaction hash will be sent to the Wormholescan indexer. Continue?")) return;
    setBusy(true);
    setResult("");
    try {
      const response = await fetch(mode === "bridge" ? "/api/account/bridge-trace" : "/api/account/ofac-screening", {
        method: "POST", cache: "no-store", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "bridge" ? { network, transactionHash: subject.trim(), confirmProviderDisclosure: true } : { network, address: subject.trim() }),
      });
      const body = await response.json();
      setResult(response.ok ? JSON.stringify(body, null, 2) : (typeof body?.error === "string" ? body.error : "Research unavailable."));
    } catch { setResult("Research unavailable."); }
    finally { setBusy(false); }
  }
  return (
    <section className="mt-5 rounded-3xl border border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-100">Research pilots</h2>
      <p className="mt-2 text-xs text-zinc-400">Bounded source observations; no risk score or identity verdict. Availability requires enabled, reviewed data sources.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <select aria-label="Research type" disabled={busy} value={mode} onChange={event => { setMode(event.target.value === "ofac" ? "ofac" : "bridge"); setNetwork("ethereum"); setSubject(""); setResult(""); }} className="rounded-xl border border-zinc-800 bg-black p-3 text-sm">
          <option value="bridge">Wormhole transaction correlation</option>
          <option value="ofac">OFAC exact address screening</option>
        </select>
        <select aria-label="Network" disabled={busy} value={network} onChange={event => { setNetwork(event.target.value); setResult(""); }} className="rounded-xl border border-zinc-800 bg-black p-3 text-sm">
          {(mode === "bridge" ? BRIDGE_NETWORKS : OFAC_NETWORKS).map(id => <option key={id} value={id}>{id}</option>)}
        </select>
      </div>
      <input aria-label={mode === "bridge" ? "Source transaction hash" : "Address"} disabled={busy} maxLength={200} value={subject} onChange={event => { setSubject(event.target.value); setResult(""); }} placeholder={mode === "bridge" ? "Source transaction hash" : "Exact address"} autoComplete="off" spellCheck={false} className="mt-3 w-full rounded-xl border border-zinc-800 bg-black/30 p-3 text-sm"/>
      <button type="button" onClick={run} disabled={busy || !subject.trim()} className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-xs text-white disabled:opacity-40">{busy ? "Checking..." : "Check evidence"}</button>
      {result && <pre className="mt-4 whitespace-pre-wrap break-all text-xs text-zinc-300">{result}</pre>}
      <p className="mt-3 text-xs text-zinc-500">{mode === "bridge" ? "Only reported Wormhole operations from a bounded indexer response; no independent finality or complete fund tracing." : "Only exact matches against the configured recent OFAC snapshot. No match does not mean safe or legally cleared."}</p>
    </section>
  );
}
