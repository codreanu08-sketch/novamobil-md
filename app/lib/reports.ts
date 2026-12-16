import {
  blank,
  totals,
  today,
  type Order,
  type RecordData,
} from "./operations";
export type Entry = Pick<
  Order,
  "id" | "orderSource" | "created_at" | "items" | "total" | "status"
>;
export type Offer = {
  product_id: number;
  product_title: string;
  supplier_id: string;
  purchase_bani: number;
  extra_bani: number;
};
export type Goal = { month: string; sales: number; margin: number };
export type History = {
  id: string;
  product_id: number;
  title: string;
  supplier: string | null;
  at_time: string;
  previous: number | null;
  amount: number | null;
  kind: string;
};
const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Chisinau" });
export function report(
  orders: Entry[],
  records: RecordData[],
  month: string,
  now = today(),
) {
  const ops = new Map(
    records.map((r) => [r.source + ":" + r.order_id, r.details]),
  );
  const suppliers = new Map<
    string,
    {
      id: string;
      amount: number;
      lines: number;
      late: number;
      checked: number;
      onTime: number;
      received: number;
      canceled: number;
    }
  >();
  const products = new Map<
    number,
    { id: number; title: string; units: number; profit: number }
  >();
  const trend = Array.from({ length: 12 }, (_, i) => ({
    month: new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 12 + i, 1))
      .toISOString()
      .slice(0, 7),
    sales: 0,
    cost: 0,
    profit: 0,
    count: 0,
    complete: 0,
    unknown: 0,
  }));
  let skipped = 0;
  for (const o of orders) {
    const m = fmt.format(new Date(o.created_at)).slice(0, 7),
      point = trend.find((t) => t.month === m);
    if (!point) continue;
    const d = ops.get(o.orderSource + ":" + o.id) || blank;
    if (m === month)
      for (const p of d.purchases) {
        if (p.state === "Schiță") continue;
        const s = suppliers.get(p.supplier) || {
          id: p.supplier,
          amount: 0,
          lines: 0,
          checked: 0,
          onTime: 0,
          received: 0,
          late: 0,
          canceled: 0,
        };
        suppliers.set(p.supplier, s);
        if (p.state === "Anulată") {
          s.canceled++;
          continue;
        }
        s.lines++;
        s.amount += p.qty * p.unit;
        if (p.state === "Recepționată") {
          s.received++;
          if (p.due && p.received) {
            s.checked++;
            if (p.received <= p.due) s.onTime++;
          }
        } else if (p.due && p.due < now) s.late++;
      }
    if (o.status !== "Livrată") continue;
    const v = totals(o as Order, d, []);
    point.count++;
    if (v.total === null) {
      point.unknown++;
      continue;
    }
    point.sales += v.total;
    if (v.profit === null) continue;
    point.profit += v.profit;
    point.cost += v.cost;
    point.complete++;
    if (m !== month) continue;
    let lines = o.items;
    if (typeof lines === "string") {
      try {
        lines = JSON.parse(lines);
      } catch {
        lines = [];
      }
    }
    if (!Array.isArray(lines) || !lines.length) {
      skipped++;
      continue;
    }
    const grouped = new Map<
      number,
      {
        id: number;
        title: string;
        units: number;
        weight: number;
        cost: number;
        bought: number;
      }
    >();
    let invalid = false;
    for (const l of lines) {
      const id = l?.id,
        qty = Number(l?.quantity ?? l?.qty),
        price = Number(l?.unitPrice ?? l?.price);
      if (
        !Number.isSafeInteger(id) ||
        !Number.isSafeInteger(qty) ||
        qty <= 0 ||
        !(price > 0) ||
        !Number.isFinite(price)
      ) {
        invalid = true;
        break;
      }
      const item = grouped.get(id) || {
        id,
        title: String(l.title || "#" + id).split("|")[0],
        units: 0,
        weight: 0,
        cost: 0,
        bought: 0,
      };
      item.units += qty;
      item.weight += Math.round(price * 100) * qty;
      grouped.set(id, item);
    }
    for (const p of d.purchases) {
      if (p.state === "Anulată") continue;
      const row =
        p.productId === undefined && grouped.size === 1
          ? [...grouped.values()][0]
          : grouped.get(p.productId ?? -1);
      if (!row) {
        invalid = true;
        break;
      }
      row.cost += p.unit * p.qty;
      row.bought += p.qty;
    }
    const entries = [...grouped.values()];
    if (
      invalid ||
      !entries.length ||
      entries.some((x) => x.units !== x.bought || !x.weight)
    ) {
      skipped++;
      continue;
    }
    const sum = entries.reduce((a, x) => a + x.weight, 0),
      pool = v.total - d.transport - d.assembly - d.other;
    let allocated = 0;
    entries.forEach((x, i) => {
      const share =
        i === entries.length - 1
          ? pool - allocated
          : Math.round((pool * x.weight) / sum);
      allocated += share;
      const item = products.get(x.id) || {
        id: x.id,
        title: x.title,
        units: 0,
        profit: 0,
      };
      item.units += x.units;
      item.profit += share - x.cost;
      products.set(x.id, item);
    });
  }
  return {
    trend,
    skipped,
    products: [...products.values()].sort((a, b) => b.profit - a.profit),
    suppliers: [...suppliers.values()].sort((a, b) => b.amount - a.amount),
  };
}
