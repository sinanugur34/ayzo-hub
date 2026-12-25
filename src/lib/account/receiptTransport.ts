/** Transport shape only. Server authenticates every receipt before using it. */
export function readServerEvidenceReceipt(value: unknown): { payload: string; mac: string } | undefined {
  if (!value || typeof value !== "object") return undefined;
  const receipt = (value as Record<string, unknown>).serverEvidenceReceipt;
  if (!receipt || typeof receipt !== "object") return undefined;
  const { payload, mac } = receipt as Record<string, unknown>;
  if (typeof payload !== "string" || payload.length > 87382 || !/^[A-Za-z0-9_-]+$/.test(payload) ||
      typeof mac !== "string" || !/^[a-f0-9]{64}$/.test(mac)) return undefined;
  return { payload, mac };
}
