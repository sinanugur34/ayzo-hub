import { isRecord } from "../account/validation";
import { receiptSubject } from "../account/serverEvidenceReceipt";

export const OFAC_CURRENCIES = { bitcoin: "XBT", ethereum: "ETH", litecoin: "LTC", xrp: "XRP" } as const;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SHA = /^[a-f0-9]{64}$/;
function currency(network: string) { return Object.prototype.hasOwnProperty.call(OFAC_CURRENCIES, network) ? OFAC_CURRENCIES[network as keyof typeof OFAC_CURRENCIES] : null; }
export function screeningAddress(network: string, value: string) {
  if (!currency(network)) return null;
  const subject = receiptSubject(network, value);
  if (!subject) return null;
  if (network === "bitcoin" && /^bc1/i.test(subject.address) || network === "litecoin" && /^ltc1/i.test(subject.address)) return subject.address.toLowerCase();
  return subject.address;
}
type RecordEntry = { network: string; currency: string; address: string; uid: string };
export function parseOfacSnapshot(value: unknown, now = Date.now()) {
  if (!isRecord(value) || value.version !== 1 || value.source !== "ofac-sdn-legacy-xml" ||
      typeof value.sourceSha256 !== "string" || !SHA.test(value.sourceSha256) ||
      typeof value.retrievedAt !== "string" || !Array.isArray(value.records) ||
      value.records.length < 1 || value.records.length > 20_000) return null;
  const retrieved = Date.parse(value.retrievedAt);
  if (!Number.isFinite(retrieved) || retrieved > now || now - retrieved >= MAX_AGE_MS) return null;
  const records: RecordEntry[] = [];
  for (const row of value.records) {
    if (!isRecord(row) || typeof row.network !== "string" || typeof row.address !== "string" ||
        typeof row.uid !== "string" || !/^\d{1,20}$/.test(row.uid) || row.currency !== currency(row.network)) return null;
    const address = screeningAddress(row.network, row.address);
    if (!address) return null;
    records.push({ network: row.network, address, uid: row.uid, currency: row.currency as string });
  }
  return { version: 1, source: value.source, sourceSha256: value.sourceSha256, retrievedAt: value.retrievedAt, records };
}
export function screenOfacAddress(network: string, address: string, dataset: unknown, now = Date.now()) {
  const normalized = screeningAddress(network, address);
  const snapshot = parseOfacSnapshot(dataset, now);
  const limitation = "Exact address match against the operator-imported legacy OFAC SDN XML identifiers for the selected currency only. Listings are not exhaustive; a non-match is not clearance. Verify matches at the official source. No ownership, identity or legal verdict.";
  if (!normalized || !snapshot) return { status: "unavailable", matches: [], limitation };
  const matches = snapshot.records.filter(row => row.network === network && row.address === normalized)
    .map(row => ({ uid: row.uid, currency: row.currency }));
  return { status: matches.length ? "exact-match" : "no-exact-match-in-snapshot", matches,
    source: snapshot.source, sourceSha256: snapshot.sourceSha256, retrievedAt: snapshot.retrievedAt,
    officialSource: "https://ofac.treasury.gov/sanctions-list-service/", limitation };
}
