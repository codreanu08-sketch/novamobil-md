import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { seed, Catalog } from "./data";
export function supabaseUrl() {
  const raw = process.env.SUPABASE_URL?.trim();
  if (!raw) throw new Error("SUPABASE_URL is not configured");
  return raw
    .replace(/\/+$/, "")
    .replace(/\/(?:rest\/v1|auth\/v1|storage\/v1)$/i, "");
}
export const db = () =>
  createClient(supabaseUrl(), process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
function normalizeCatalog(value: any): Catalog {
  const products = Array.isArray(value?.products)
    ? value.products.map((product: any) => ({
        ...(seed.products.find((row) => row.id === product.id) || {}),
        ...product,
        stockCount: Number.isSafeInteger(product.stockCount)
          ? product.stockCount
          : -1,
        subcategory: Number.isSafeInteger(product.subcategory)
          ? product.subcategory
          : product.category,
      }))
    : seed.products;
  const categories = Array.isArray(value?.categories)
    ? value.categories.map((category: any) => ({
        ...(seed.categories.find((row) => row.id === category.id) || {}),
        ...category,
        menuImage:
          category.menuImage ||
          products.find((product: any) => product.category === category.id)
            ?.image ||
          "/0.webp",
      }))
    : seed.categories;
  const subcategories = Array.isArray(value?.subcategories)
    ? value.subcategories
    : categories.map(
        (category: any) =>
          seed.subcategories.find((row) => row.category === category.id) || {
            id: category.id,
            category: category.id,
            title: category.title,
          },
      );
  return {
    ...seed,
    ...value,
    products,
    categories,
    subcategories,
  } as Catalog;
}
export const catalog = cache(async function catalog(): Promise<Catalog> {
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_URL) {
    if (process.env.PUBLIC_SITE === "true")
      throw new Error("Catalog database not configured");
    return seed;
  }
  const { data, error } = await db()
    .from("nova_catalog")
    .select("content")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data?.content) {
    if (process.env.PUBLIC_SITE === "true")
      throw new Error("Catalog unavailable");
    return seed;
  }
  return normalizeCatalog(data.content);
});

// Paginated, lightweight source for the sitemap after the additive migration.
export async function sitemapCatalog() {
  if (process.env.CATALOG_INDEX_ENABLED !== "true") return catalog();
  async function rows(table: "nova_products" | "nova_categories") {
    const result: { id: number; title: string; category: number }[] = [];
    for (let start = 0; ;) {
      const { data, error } = await db()
        .from(table)
        .select(table === "nova_products" ? "id,title,category_id" : "id,title")
        .order("id")
        .range(start, start + 499);
      if (error) throw error;
      if (!data?.length) return result;
      for (const row of data as unknown as {
        id: number;
        title: string;
        category_id: number;
      }[])
        result.push({
          id: row.id,
          title: row.title,
          category: row.category_id,
        });
      start += data.length;
    }
  }
  const [products, categories] = await Promise.all([
    rows("nova_products"),
    rows("nova_categories"),
  ]);
  return { products, categories };
}

// Bounded to one immutable catalog per process. Validate its revision in the
// same database snapshot as the page. Never use it as a fallback on error.
type Snapshot = {revision:string; value:Catalog; until:number};
type WindowResult = {count:number; ids:number[]};
let latest:Snapshot|undefined;
export const storefront = cache(async (category:number|null, query:string):Promise<{value:Catalog;page?:WindowResult}>=>{
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return {value:await catalog()};
  const previous=latest && latest.until>Date.now()?latest:undefined;
  const {limits,sort,number}=JSON.parse(query);
  const {data,error}=await db().rpc("nova_storefront_read",{
    known_revision:previous?.revision??null,category_key:category,filters:limits,
    ordering:sort,page_number:Math.min(number,2147483647)
  });
  if(!error && data?.revision){
    const value=data.content?normalizeCatalog(data.content):previous?.revision===data.revision?previous?.value:undefined;
    if(value){
      if(data.content)latest={value,revision:data.revision,until:Date.now()+60_000};
      const page=data.page;
      return {value,page:page&&Array.isArray(page.ids)&&Number.isSafeInteger(page.count)?page:undefined};
    }
  }
  // Existing installations without this migration can still browse.
  if(error)console.warn("Storefront read fallback",error.code);
  return {value:await catalog()};
});
