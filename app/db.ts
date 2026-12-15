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
          products.find((product: any) => product.category === category.id)?.image ||
          "/0.webp",
      }))
    : seed.categories;
  const subcategories = Array.isArray(value?.subcategories)
    ? value.subcategories
    : categories.map((category: any) =>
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
export async function catalog(): Promise<Catalog> {
  if (!process.env.SUPABASE_SECRET_KEY) return seed;
  const { data, error } = await db()
    .from("nova_catalog")
    .select("content")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!data?.content) {
    const { error: seedError } = await db()
      .from("nova_catalog")
      .upsert({ id: 1, content: seed });
    if (seedError) throw seedError;
    return seed;
  }
  return normalizeCatalog(data.content);
}
