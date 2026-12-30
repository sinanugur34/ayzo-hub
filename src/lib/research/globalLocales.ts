import extra from "./global-index-locales.json";

export const researchSlugs = ["bitcoin-block-170","solana-bundle-evidence","holder-concentration-evidence","funding-provenance","developer-history-evidence","cross-chain-evidence"] as const;
export type ResearchSlug = typeof researchSlugs[number];
export const researchLocales = ["en","tr","es",...Object.keys(extra)] as const;
export type ResearchLocale = "en" | "tr" | "es" | keyof typeof extra;
export function isResearchLocale(value: string): value is ResearchLocale {
  return researchLocales.includes(value);
}
export const researchLanguageTag = (locale: string) => locale === "zh-hans" ? "zh-Hans" : locale === "zh-hant" ? "zh-Hant" : locale;
export const researchIndexPath = (locale: string) => locale === "en" ? "/research" : "/research/" + locale;
const origin = "https://app.ayzo.io";
export const researchLanguages = Object.fromEntries([...researchLocales.map(locale => [researchLanguageTag(locale),origin + researchIndexPath(locale)]),["x-default",origin + "/research"]]);
export const researchLocaleNames: Record<string,string> = { en: "English", tr: "Türkçe", es: "Español", ...Object.fromEntries(Object.entries(extra).map(([locale,copy])=>[locale,copy.name])) };
export const extraResearchCopy = extra;
