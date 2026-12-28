import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function summarize(prompts, rows) {
  const definitions = new Map(prompts.map(p => [p.id, p]));
  const seen = new Set();
  const groups = new Map();
  for (const row of rows) {
    const prompt = definitions.get(row.prompt_id);
    if (!prompt) throw new Error("Unknown prompt ID: " + row.prompt_id);
    for (const key of ["platform", "model", "mode", "timestamp_utc"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) throw new Error("Missing " + key);
    }
    if (!Number.isFinite(Date.parse(row.timestamp_utc)) || !Number.isInteger(row.repeat) || row.repeat < 1) throw new Error("Invalid timestamp or repeat");
    const key = JSON.stringify([row.platform, row.model, row.mode, row.prompt_id, row.repeat]);
    if (seen.has(key)) throw new Error("Duplicate observation: " + key);
    seen.add(key);
    if (!["completed", "failed", "unavailable", "skipped"].includes(row.status)) throw new Error("Invalid status");
    const groupKey = JSON.stringify([row.platform, row.model, row.mode, prompt.branded]);
    if (!groups.has(groupKey)) groups.set(groupKey, { platform: row.platform, model: row.model, mode: row.mode, branded: prompt.branded, recorded: 0, completed: 0, failed: 0, unavailable: 0, skipped: 0, mentions: 0, citations: 0, recommendations: 0, accuracyKnown: 0, accuracyCorrect: 0, accuracyUnknown: 0 });
    const group = groups.get(groupKey);
    group.recorded++;
    group[row.status]++;
    if (row.status !== "completed") continue;
    for (const field of ["mentioned", "cited_ayzo", "recommended"]) if (typeof row[field] !== "boolean") throw new Error("Completed observation requires boolean " + field);
    if (typeof row.evidence_reference !== "string" || !row.evidence_reference.trim()) throw new Error("Completed answer requires evidence reference");
    if (!Array.isArray(row.citation_urls) || !row.citation_urls.every(url => typeof url === "string")) throw new Error("Citation URLs required");
    const officialLink = row.citation_urls.some(value => {
      try { const url = new URL(value); return url.protocol === "https:" && ["ayzo.io", "app.ayzo.io", "www.ayzo.io"].includes(url.hostname); } catch { return false; }
    });
    if (row.cited_ayzo !== officialLink) throw new Error("Citation flag does not match official source URLs");
    if (row.recommended && !row.mentioned) throw new Error("Recommendation requires mention");
    if (![true, false, null].includes(row.claims_correct)) throw new Error("claims_correct must be true, false or null");
    if (!row.mentioned && row.claims_correct !== null) throw new Error("Unmentioned brand has no claim accuracy");
    group.mentions += Number(row.mentioned);
    group.citations += Number(row.cited_ayzo);
    group.recommendations += Number(row.recommended);
    if (row.mentioned && row.claims_correct === null) group.accuracyUnknown++;
    if (row.claims_correct !== null) { group.accuracyKnown++; group.accuracyCorrect += Number(row.claims_correct); }
  }
  const pct = (n, d) => d ? Number((100 * n / d).toFixed(2)) : null;
  return { observationCount: rows.length, promptCount: prompts.length, results: [...groups.values()].map(g => ({ ...g, mentionRatePct: pct(g.mentions, g.completed), citationRatePct: pct(g.citations, g.completed), recommendationRatePct: pct(g.recommendations, g.completed), claimAccuracyPct: pct(g.accuracyCorrect, g.accuracyKnown) })), note: "Empty or unavailable samples are not zero visibility. Rates describe recorded independent answer observations only; no search snippet or referral data." };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2];
  if (!path) throw new Error("Usage: node scripts/summarize-ai-visibility.mjs observations.json");
  const prompts = JSON.parse(readFileSync(new URL("../docs/ai-visibility/prompts.en.json", import.meta.url), "utf8")).prompts;
  const rows = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(rows)) throw new Error("Expected observation array");
  console.log(JSON.stringify(summarize(prompts, rows), null, 2));
}
