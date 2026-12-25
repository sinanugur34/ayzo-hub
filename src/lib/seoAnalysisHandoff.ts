import { isLiveAnalysisNetworkId, type LiveAnalysisNetworkId } from "./networks/addressSelection";
import { isNetworkId } from "./networks/registry";

export const AYZO_RESEARCH_ORIGIN = "https://ayzo.io";
export const SEO_HANDOFF_READY = "ayzo:analysis-handoff:ready:v1";
export const SEO_HANDOFF_SUBJECT = "ayzo:analysis-handoff:subject:v1";
export const SEO_HANDOFF_ACCEPTED = "ayzo:analysis-handoff:received:v1";
export const SEO_HANDOFF_TIMEOUT_MS = 15_000;

export type SeoAnalysisHandoff = {
  network: LiveAnalysisNetworkId;
  address: string;
};

export function isSeoHandoffRequested(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.getAll("source").length === 1 &&
    params.get("source") === "seo" &&
    params.getAll("handoff").length === 1 &&
    params.get("handoff") === "1";
}

/**
 * A handoff is an unverified prefill, not an analysis or address validation.
 * No URL subject, storage, analytics or provider request is required here.
 */
export function parseSeoHandoffMessage(
  event: { origin: string; source: unknown; data: unknown },
  opener: unknown
): SeoAnalysisHandoff | null {
  if (!opener || event.source !== opener || event.origin !== AYZO_RESEARCH_ORIGIN) {
    return null;
  }

  const data = event.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;
  if (record.type !== SEO_HANDOFF_SUBJECT ||
      typeof record.network !== "string" ||
      !isNetworkId(record.network) ||
      !isLiveAnalysisNetworkId(record.network) ||
      typeof record.address !== "string" ||
      record.address.length > 128) {
    return null;
  }

  const address = record.address.trim();
  // Transport envelope only; chain-specific validation remains in the app.
  if (!/^[A-Za-z0-9._:+/=-]{1,128}$/.test(address)) return null;

  return { network: record.network, address };
}
