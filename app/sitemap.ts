import { keys, companyPath } from "./company";
import { catalogPath, shopPath, siteOrigin } from "./paths";
import type { MetadataRoute } from "next";
import { storefront } from "./db";
import { readListing, pageSize } from "./lib/listing";
import { stories, blogPath, served, cityPath } from "./lib/journal";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (
    process.env.PUBLIC_DEMO === "true" ||
    process.env.PUBLIC_SITE !== "true" ||
    process.env.SITE_INDEXING !== "true"
  )
    return [];
  const site = siteOrigin();
  const { value: content } = await storefront(
    null,
    JSON.stringify(readListing({}, Number.MAX_SAFE_INTEGER)),
  );
  const paths: MetadataRoute.Sitemap = [];
  function add(path: (lang: string) => string) {
    const languages = {
      ro: new URL(path("ro"), site).href,
      ru: new URL(path("ru"), site).href,
    };
    for (const url of Object.values(languages))
      paths.push({ url, alternates: { languages } });
  }
  add((l) => "/" + l);
  add(catalogPath);
  keys.forEach((k) => add((l) => companyPath(k, l)));
  add((l) => blogPath(l));
  stories.forEach((_, i) => add((l) => blogPath(l, i)));
  served(content.deliveryZones).forEach((z) => add((l) => cityPath(l, z)));
  const counts = new Map<number, number>();
  for (const p of content.products) {
    add((l) => shopPath(l, "p", p));
    counts.set(p.category, (counts.get(p.category) || 0) + 1);
  }
  for (const c of content.categories) {
    const n = Math.ceil((counts.get(c.id) || 0) / pageSize);
    for (let i = 1; i <= n; i++)
      add((l) => shopPath(l, "c", c) + (i > 1 ? "?page=" + i : ""));
  }
  return paths;
}
