import { z } from "zod";
const money = z.number().int().min(0).max(9999999999);
const date = z.union([z.iso.date(), z.literal("")]);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const states = [
  "Schiță",
  "Plasată",
  "Confirmată",
  "Recepționată",
  "Anulată",
] as const;
export const receipt = z.object({
  kind: z.enum(["Avans", "Încasare", "Restituire"]),
  method: z.enum(["Numerar", "Card", "Transfer"]),
  amount: money.positive(),
  date: z.iso.date(),
  ref: z.string().max(100),
});
export const details = z
  .object({
    legacy: money.nullable(),
    fee: money,
    transport: money,
    assembly: money,
    other: money,
    purchases: z
      .array(
        z.object({
          supplier: z.uuid(),
          item: z.string().trim().min(1).max(300),
          qty: z.number().int().positive().max(9999),
          unit: money.positive(),
          state: z.enum(states),
          due: date,
          productId: z.number().int().nonnegative().optional(),
          received: date.optional(),
        }),
      )
      .max(100),
    day: date,
    start: time,
    end: time,
    team: z.string().trim().max(100),
    job: z.enum(["Livrare", "Montaj", "Livrare și montaj"]),
    notes: z.string().max(1000),
    complete: z.boolean(),
  })
  .refine((x) => !x.day || (x.team.length > 0 && x.start < x.end))
  .refine((x) => !x.complete || x.purchases.some((p) => p.state !== "Anulată"));
export const payload = z.object({
  source: z.enum(["orders", "nova_orders"]),
  order_id: z.uuid(),
  version: z.number().int().nonnegative(),
  details,
  payment: receipt.optional(),
});
export type Details = z.infer<typeof details>;
export type Receipt = z.infer<typeof receipt>;
export type Order = {
  id: string;
  orderSource: "orders" | "nova_orders";
  status: string;
  total?: number | null;
  name: string;
  phone: string;
  city?: string;
  address?: string;
  created_at: string;
  items: unknown;
  notes?: string;
};
export type RecordData = {
  source: string;
  order_id: string;
  version: number;
  details: Details;
  receipts: Receipt[];
};
export const blank: Details = {
  legacy: null,
  fee: 0,
  transport: 0,
  assembly: 0,
  other: 0,
  purchases: [],
  day: "",
  start: "09:00",
  end: "11:00",
  team: "",
  job: "Livrare",
  notes: "",
  complete: false,
};
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Chisinau" }).format(
    new Date(),
  );
export function totals(order: Order, d: Details, receipts: Receipt[]) {
  const base =
    order.total == null ? d.legacy : Math.round(Number(order.total) * 100);
  const canceled = order.status === "Anulată";
  const total = canceled ? 0 : base === null ? null : base + d.fee;
  const paid = receipts.reduce(
    (s, r) => s + (r.kind === "Restituire" ? -r.amount : r.amount),
    0,
  );
  const cost =
    d.transport +
    d.assembly +
    d.other +
    d.purchases.reduce(
      (s, p) => s + (p.state === "Anulată" ? 0 : p.qty * p.unit),
      0,
    );
  return {
    total,
    paid,
    cost,
    balance: total === null ? null : total - paid,
    profit: total === null || !d.complete ? null : total - cost,
  };
}
