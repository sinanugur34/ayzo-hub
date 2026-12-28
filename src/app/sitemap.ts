import type { MetadataRoute } from "next";
import { productReferenceLanguages, productReferenceLocales } from "../lib/productReferenceLanguages";

// Explicit allowlist: never publish account, admin, analysis or evidence-share URLs.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://app.ayzo.io/" },
    ...productReferenceLocales.map(locale => ({
      url: productReferenceLanguages[locale],
      alternates: { languages: productReferenceLanguages },
    })),
  ];
}
