import type { items } from "../data";
export type Product = (typeof items)[number] & { sales?: Strategy };
export type Strategy = {
  mode: "manual" | "auto" | "off";
  extras: number[];
  upgrade: number | null;
};
export const defaults: Strategy = { mode: "auto", extras: [], upgrade: null };
export function validSales(p: Product, products: Product[]) {
  const s = p.sales;
  if (s === undefined) return true;
  return (
    !!s &&
    ["auto", "manual", "off"].includes(s.mode) &&
    Array.isArray(s.extras) &&
    s.extras.length <= 3 &&
    new Set(s.extras).size === s.extras.length &&
    s.extras.every((id) => id !== p.id && products.some((x) => x.id === id)) &&
    (s.upgrade === null ||
      (!s.extras.includes(s.upgrade) &&
        s.upgrade !== p.id &&
        products.some((x) => x.id === s.upgrade && x.category === p.category)))
  );
}
const pair: Record<string, string[]> = {
  mese: ["scaune"],
  scaune: ["mese"],
  canapele: ["living"],
  living: ["canapele"],
  paturi: ["saltele", "noptiere", "dulapuri"],
  saltele: ["paturi"],
  dulapuri: ["noptiere"],
  dormitoare: ["dulapuri"],
};
export function recommend(
  p: Product,
  size: string,
  all: Product[],
  category: (a: Product) => string,
  price: (a: Product) => number,
  dim: (s: string) => string | null,
  excluded: Set<number>,
  cart: boolean,
) {
  const config = p.sales ?? defaults;
  if (config.mode === "off") return [];
  const source = category(p),
    manual = config.mode === "manual";
  const pool = all.filter(
    (x) =>
      x.id !== p.id &&
      !excluded.has(x.id) &&
      x.stockCount !== 0 &&
      x.sizes &&
      x.colors &&
      price(x) > 0,
  );
  const dest = pair[source] || [];
  const matches = (x: Product) =>
    x.sizes
      .split(";")
      .findIndex((s) => dim(size) !== null && dim(s) === dim(size));
  const extras = manual
    ? config.extras
        .map((id) => pool.find((x) => x.id === id))
        .filter((x): x is Product => !!x)
    : dest
        .map((c) =>
          pool.find(
            (x) =>
              category(x) === c &&
              (!["saltele", "paturi"].includes(c) || matches(x) >= 0),
          ),
        )
        .filter((x): x is Product => !!x);
  const result = extras.flatMap((item) => {
    const target = category(item);
    const linked =
      (source === "paturi" && target === "saltele") ||
      (source === "saltele" && target === "paturi");
    if (linked && !cart && source === "paturi") return [];
    const index = linked ? matches(item) : 0;
    return index < 0 ? [] : [{ item, index, locked: linked, upgrade: false }];
  });
  const higher = pool
    .filter(
      (x) =>
        x.category === p.category &&
        price(x) > price(p) &&
        (manual
          ? config.upgrade === x.id
          : price(x) <= price(p) * 1.35 && x.subcategory === p.subcategory),
    )
    .sort((a, b) => price(a) - price(b))
    .find((x) => !["saltele", "paturi"].includes(source) || matches(x) >= 0);
  if (higher)
    result.unshift({
      item: higher,
      index: Math.max(0, matches(higher)),
      locked: ["saltele", "paturi"].includes(source),
      upgrade: true,
    });
  return result;
}
