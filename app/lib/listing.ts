import type { Catalog } from "../data";
import { features } from "./features";
type Item = Catalog["products"][number];
export const pageSize = 24;
export const facets = ["sizes", "material", "colors"] as const;
export type Query = Record<string, string | string[] | undefined>;
export type Limits = Record<(typeof facets)[number], string> & {
  attributes: Record<string, string>;
  min: number;
  max: number;
};
export function readListing(q: Query, ceiling: number) {
  const str = (key: string) => (typeof q[key] === "string" ? q[key] : "");
  const num = (key: string, d: number) =>
    /^\d{1,10}$/.test(str(key)) ? Number(str(key)) : d;
  const max = Math.min(ceiling, num("max", ceiling));
  const limits: Limits = {
    min: Math.min(max, num("min", 0)),
    max,
    sizes: str("sizes"),
    colors: str("colors"),
    material: str("material"),
    attributes: Object.fromEntries(
      Object.keys(q)
        .filter((k) => k.startsWith("f.") && str(k))
        .map((k) => [k.slice(2), str(k)]),
    ),
  };
  return {
    limits,
    sort: ["up", "down", "relevance"].includes(str("sort")) ? str("sort") : "",
    number: Math.max(1, num("page", 1)),
  };
}
export function listingQuery(
  l: Limits,
  sort: string,
  n: number,
  ceiling: number,
) {
  const q = new URLSearchParams();
  if (n > 1) q.set("page", String(n));
  if (l.min) q.set("min", String(l.min));
  if (l.max < ceiling) q.set("max", String(l.max));
  if (sort) q.set("sort", sort);
  for (const key of facets) if (l[key]) q.set(key, l[key]);
  for (const [k, v] of Object.entries(l.attributes)) if (v) q.set("f." + k, v);
  return q.size ? "?" + q.toString() : "";
}
export function priceLookup(discounts: Catalog["discounts"]) {
  const rates = new Map<number, number>();
  for (const d of discounts)
    if (!rates.has(d.product)) rates.set(d.product, d.percent);
  return (a: Item) =>
    Math.round((a.price * (100 - (rates.get(a.id) || 0))) / 100);
}
export function listing(
  items: Item[],
  limits: Limits,
  sort: string,
  price: (a: Item) => number,
) {
  const attrs = Object.entries(limits.attributes).filter(([, v]) => v);
  const keys = facets.filter((k) => limits[k]);
  const result = items.filter((a) => {
    const cost = price(a);
    return (
      cost >= limits.min &&
      cost <= limits.max &&
      keys.every((k) => a[k].split(";").includes(limits[k])) &&
      attrs.every(([name, value]) =>
        features(a).some((f) => f.name === name && f.value === value),
      )
    );
  });
  if (sort === "relevance") result.sort((a, b) => stockRank(b) - stockRank(a));
  else if (sort === "up" || sort === "down")
    result.sort((a, b) => (sort === "down" ? -1 : 1) * (price(a) - price(b)));
  return result;
}
// Only storefront fields cross the server/client boundary. Keep a column dictionary
// when it actually saves space, e.g. repeated fabrics, dimensions or stock labels.
const fields = [
  "id",
  "title",
  "category",
  "subcategory",
  "price",
  "image",
  "detail",
  "sizes",
  "material",
  "colors",
  "stock",
  "stockCount",
  "features",
  "sales",
] as const;
type Field = (typeof fields)[number];
type Column = { key: Field; values: unknown[]; refs?: number[] };
export function pack(items: Item[], active?: number) {
  const columns: Column[] = [];
  for (const key of fields) {
    const values = items.map(
      (a) => (a as Record<string, unknown>)[key] ?? null,
    );
    if (values.every((x) => x === null)) continue;
    if (
      values.length > pageSize &&
      values.every((x) => typeof x === "string" || x === null)
    ) {
      const lookup = new Map<unknown, number>();
      const refs = values.map((v) => {
        if (!lookup.has(v)) lookup.set(v, lookup.size);
        return lookup.get(v)!;
      });
      if (lookup.size * 2 < values.length) {
        columns.push({ key, values: Array.from(lookup.keys()), refs });
        continue;
      }
    }
    columns.push({ key, values });
  }
  const item = items.find((a) => a.id === active) as
    { gallery?: unknown } | undefined;
  return { columns, active, gallery: item?.gallery };
}
export function unpack(index: ReturnType<typeof pack>): Item[] {
  const count = index.columns.find((c) => c.key === "id")?.values.length ?? 0;
  return Array.from({ length: count }, (_, i) => {
    const row: Record<string, unknown> = {};
    for (const c of index.columns) {
      const value = c.values[c.refs ? c.refs[i] : i];
      if (value !== null) row[c.key] = value;
    }
    if (row.id === index.active && index.gallery) row.gallery = index.gallery;
    return row as Item;
  });
}

export function stockRank(p: Item) {
  return p.stockCount > 0 ? 2 : p.stockCount === 0 ? 0 : 1;
}
// The input already matches every term. Score title matches once per item.
export function rankMatches(
  rows: Item[],
  words: string[],
  clean: (text: string) => string,
) {
  const phrase = words.join(" ");
  return rows
    .map((p) => {
      const names = p.title.split("|").map(clean);
      const score = phrase
        ? Math.max(
            ...names.map(
              (n) =>
                (n === phrase
                  ? 1000
                  : n.startsWith(phrase)
                    ? 500
                    : n.includes(phrase)
                      ? 250
                      : 0) +
                words.reduce(
                  (v, w) =>
                    v +
                    (n.split(/\s+/).includes(w) ? 10 : n.includes(w) ? 3 : 0),
                  0,
                ),
            ),
          )
        : 0;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || stockRank(b.p) - stockRank(a.p))
    .map((r) => r.p);
}

export function restoredListing(
  hash: string,
  category: number,
  ceiling: number,
) {
  const prefix = "#catalog-" + category + "?";
  if (!hash.startsWith(prefix)) return "";
  const params = Object.fromEntries(
    new URLSearchParams(hash.slice(prefix.length)),
  );
  const { limits, sort, number } = readListing(params, ceiling);
  return listingQuery(limits, sort, number, ceiling);
}
