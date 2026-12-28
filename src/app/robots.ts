import type { MetadataRoute } from "next";

// The Hub previously returned 404 for robots.txt. Preserve its existing
// open crawl behavior and advertise only the public discovery sitemap.
// Robots directives are not authorization or consent to model training.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://app.ayzo.io/sitemap.xml",
  };
}
