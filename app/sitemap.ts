import {keys,companyPath} from "./company";
import { shopPath, siteOrigin } from "./paths";
import type { MetadataRoute } from "next";
import { sitemapCatalog } from "./db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (
    process.env.PUBLIC_SITE !== "true" ||
    process.env.SITE_INDEXING !== "true"
  )
    return [];
  const site = siteOrigin();
  const content = await sitemapCatalog();
  const staticPages: MetadataRoute.Sitemap = ["ro", "ru"].map((lang) => ({
    url: new URL(`/${lang}`, site).toString(),
    changeFrequency: "weekly",
    priority: 1,
  }));
  const productPages: MetadataRoute.Sitemap = ["ro", "ru"].flatMap((lang) =>
    content.products.map((product) => ({
      url: new URL(shopPath(lang, "p", product), site).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  );
  const ids = new Set(content.products.map((p) => p.category));
  const categories = ["ro", "ru"].flatMap((lang) =>
    content.categories
      .filter((c) => ids.has(c.id))
      .map((c) => ({ url: new URL(shopPath(lang, "c", c), site).href })),
  );
  const companyPages=["ro","ru"].flatMap(lang=>keys.map(key=>({url:new URL(companyPath(key,lang),site).href})));
  return [...companyPages,...staticPages, ...categories, ...productPages];
}
