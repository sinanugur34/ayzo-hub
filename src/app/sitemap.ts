import type { MetadataRoute } from "next";

// Explicit allowlist: never publish account, admin, analysis or evidence-share URLs.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://app.ayzo.io/" },
    { url: "https://app.ayzo.io/product-reference" },
  ];
}
