"use client";

import { useState } from "react";

export default function SharedEvidenceViewer() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [evidence, setEvidence] = useState<string | null>(null);
  const [expires, setExpires] = useState("");

  async function openEvidence() {
    if (busy) return;
    const capability = code.trim() || window.location.hash.slice(1);
    // Keep the bearer capability out of the URL before sending the request.
    window.history.replaceState(null, "", window.location.pathname);
    setCode("");
    setBusy(true);
    setError("");
    setEvidence(null);
    setExpires("");
    try {
      const response = await fetch("/api/public/evidence-share", {
        method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: capability }),
      });
      const body = await response.json();
      if (!response.ok || !body.evidence) throw Error("Shared evidence unavailable, expired or revoked.");
      setEvidence(JSON.stringify(body.evidence, null, 2));
      setExpires(typeof body.expiresAt === "string" ? body.expiresAt : "");
    } catch { setError("Shared evidence unavailable, expired or revoked."); }
    finally { setBusy(false); }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-semibold text-zinc-100">AYZO shared evidence</h1>
      <p className="mt-3 text-sm text-zinc-400">This is an explicitly shared, time-limited evidence snapshot. Anyone possessing its code can view the shared subject and bounded observations until expiration or revocation.</p>
      <label className="mt-6 block text-xs text-zinc-300" htmlFor="share-code">Share code (optional when opening a share link)</label>
      <input id="share-code" type="password" maxLength={80} value={code} onChange={event => setCode(event.target.value)} autoComplete="off" spellCheck={false} className="mt-2 w-full rounded-xl border border-zinc-800 bg-black/30 p-3 text-sm" />
      <button type="button" disabled={busy} onClick={openEvidence} className="mt-3 rounded-xl bg-violet-600 px-5 py-3 text-sm text-white disabled:opacity-50">{busy ? "Opening..." : "Open shared evidence"}</button>
      {error && <p role="alert" className="mt-4 text-sm text-amber-300">{error}</p>}
      {evidence && <section className="mt-6 rounded-2xl border border-zinc-800 p-5">
        <h2 className="font-medium text-zinc-100">Server-authenticated snapshot at retrieval</h2>
        <p className="mt-2 text-xs text-zinc-400">Share expiry: {expires}. Previously viewed or copied information cannot be recalled. This is not independent blockchain proof or a safety verdict.</p>
        <pre className="mt-4 whitespace-pre-wrap break-all text-xs text-zinc-300">{evidence}</pre>
        <button type="button" onClick={() => { setEvidence(null); setExpires(""); }} className="mt-4 text-xs text-violet-300">Clear displayed evidence</button>
      </section>}
    </main>
  );
}
