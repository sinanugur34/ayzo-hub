import type { MetadataRoute } from "next";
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
    { url: "https://app.ayzo.io/research" },
    ...productReferenceLocales.map(locale => ({
      url: productReferenceLanguages[locale],
      alternates: { languages: productReferenceLanguages },
    })),
  ];
}
