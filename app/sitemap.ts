import type { MetadataRoute } from "next";
import { catalog } from "./db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.PUBLIC_SITE !== "true" || process.env.SITE_INDEXING !== "true")
    return [];
  const site = process.env.SITE_URL || "https://novamobil-md.onrender.com";
  const content = await catalog();
  const staticPages: MetadataRoute.Sitemap = ["ro", "ru"].map((lang) => ({
    url: new URL(`/${lang}`, site).toString(),
    changeFrequency: "weekly",
    priority: 1,
  }));
  const productPages: MetadataRoute.Sitemap = ["ro", "ru"].flatMap((lang) =>
    content.products.map((product) => ({
      url: new URL(`/${lang}/p/${product.id}`, site).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  );
  return [...staticPages, ...productPages];
}
