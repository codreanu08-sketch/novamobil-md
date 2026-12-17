import { facets, type Limits } from "./listing";
import { features } from "./features";
import type { Catalog } from "../data";
type Product = Catalog["products"][number];

// Count replacements, not intersections with a previous choice in the same group.
export function facetCounts(
  items: Product[],
  limits: Limits,
  price: (p: Product) => number,
  technical: boolean,
) {
  const counts = new Map<string, Map<string, number>>();
  const selected = Object.entries(limits.attributes).filter(([, v]) => v);
  const keys = facets.filter((k) => limits[k]);
  for (const item of items) {
    const cost = price(item);
    if (cost < limits.min || cost > limits.max) continue;
    const fields = features(item);
    const missed: string[] = [];
    for (const k of keys)
      if (!item[k].split(";").includes(limits[k])) missed.push(k);
    if (missed.length > 1) continue;
    for (const [name, value] of selected) {
      if (!fields.some((f) => f.name === name && f.value === value))
        missed.push("f." + name);
      if (missed.length > 1) break;
    }
    if (missed.length > 1) continue;
    function add(k: string, v: string) {
      let group = counts.get(k);
      if (!group) counts.set(k, (group = new Map()));
      group.set(v, (group.get(v) || 0) + 1);
    }
    for (const k of facets)
      if (!missed.length || missed[0] === k)
        for (const v of new Set(item[k].split(";"))) add(k, v);
    if (technical)
      for (const f of fields) {
        const key = "f." + f.name;
        if (!missed.length || missed[0] === key) add(key, f.value);
      }
  }
  return (key: string, value: string) => counts.get(key)?.get(value) ?? 0;
}
