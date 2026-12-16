import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const indexable =
    process.env.PUBLIC_DEMO !== "true" && process.env.PUBLIC_SITE === "true" && process.env.SITE_INDEXING === "true";
  const site = process.env.SITE_URL || "https://novamobil-md.onrender.com";
  return {
    rules: indexable
      ? { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }
      : { userAgent: "*", disallow: "/" },
    ...(indexable ? { sitemap: new URL("/sitemap.xml", site).toString() } : {}),
  };
}
