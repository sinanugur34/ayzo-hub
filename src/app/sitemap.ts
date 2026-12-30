import type { MetadataRoute } from "next";
import { methodEntries } from "../lib/research/methodRegistry";
import { researchLocales, researchLanguages, researchIndexPath, researchSlugs } from "../lib/research/globalLocales";
import { productReferenceLanguages, productReferenceLocales } from "../lib/productReferenceLanguages";

// Explicit allowlist: never publish account, admin, analysis or evidence-share URLs.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://app.ayzo.io/" },
    { url: "https://app.ayzo.io/coverage-evidence" },
    { url: "https://app.ayzo.io/research/bitcoin-block-170" },
    { url: "https://app.ayzo.io/research/solana-bundle-evidence" },
    { url: "https://app.ayzo.io/research/holder-concentration-evidence" },
    { url: "https://app.ayzo.io/research/funding-provenance" },
    { url: "https://app.ayzo.io/research/developer-history-evidence" },
    { url: "https://app.ayzo.io/research/cross-chain-evidence" },
    ...researchLocales.map(locale => ({ url: "https://app.ayzo.io" + researchIndexPath(locale), alternates: { languages: researchLanguages } })),
    ...["tr","es"].flatMap(locale => researchSlugs.map(slug => ({ url: "https://app.ayzo.io/research/" + locale + "/" + slug }))),
    ...methodEntries.map(entry => ({ url: "https://app.ayzo.io" + entry.path })),
    ...productReferenceLocales.map(locale => ({
      url: productReferenceLanguages[locale],
      alternates: { languages: productReferenceLanguages },
    })),
  ];
}
