import type { Catalog } from "../data";
import type { Offer } from "./reports";

export function propose(
  catalog: Catalog,
  offers: Offer[],
  limit: number,
  target: number,
  category: string,
) {
  const current = new Set(catalog.discounts.map((d) => d.product));
  const costs = new Map<number, number>();
  const products = new Map(catalog.products.map((p) => [p.id, p]));
  for (const row of offers) {
    const cost = row.purchase_bani + row.extra_bani;
    if (
      products.get(row.product_id)?.title === row.product_title &&
      Number.isSafeInteger(cost) &&
      cost > 0
    )
      costs.set(row.product_id, Math.max(costs.get(row.product_id) || 0, cost));
  }
  const eligible: {
    id: number;
    title: string;
    percent: number;
    old: number;
    price: number;
    profit: number;
    margin: number;
  }[] = [];
  const excluded: { id: number; title: string; reason: string }[] = [];
  const valid =
    Number.isInteger(limit) &&
    limit >= 1 &&
    limit <= 99 &&
    Number.isInteger(target) &&
    target >= 0 &&
    target <= 9999;
  if (valid)
    for (const p of catalog.products) {
      if (category !== "" && String(p.category) !== category) continue;
      const cost = costs.get(p.id);
      const skip = (reason: string) =>
        excluded.push({ id: p.id, title: p.title, reason });
      if (current.has(p.id)) {
        skip("Are deja reducere");
        continue;
      }
      if (!(p.stockCount > 0)) {
        skip(p.stockCount === 0 ? "Stoc epuizat" : "Stoc neconfirmat");
        continue;
      }
      if (!cost) {
        skip("Lipsește costul confirmat");
        continue;
      }
      let accepted = false;
      for (let percent = limit; percent > 0; percent--) {
        const price = Math.round((p.price * (100 - percent)) / 100);
        const profit = price * 100 - cost;
        if (
          price > 0 &&
          price < p.price &&
          profit * 10000 >= target * price * 100
        ) {
          eligible.push({
            id: p.id,
            title: p.title,
            old: p.price,
            percent,
            price,
            profit,
            margin: profit / price,
          });
          accepted = true;
          break;
        }
      }
      if (!accepted) skip("Marjă insuficientă");
    }
  return { eligible, excluded, valid };
}
export function appendCampaign(
  existing: Catalog["discounts"],
  rows: { id: number; percent: number }[],
) {
  const used = new Set(existing.map((d) => d.product));
  let id = existing.reduce((a, d) => Math.max(a, d.id), -1);
  const next = [...existing];
  for (const row of rows)
    if (!used.has(row.id)) {
      next.push({ id: ++id, product: row.id, percent: row.percent });
      used.add(row.id);
    }
  return next;
}
