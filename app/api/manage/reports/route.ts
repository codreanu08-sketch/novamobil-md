import { adminActor, recordAdminAudit } from "../../../lib/admin";
import { db } from "../../../db";
import { report } from "../../../lib/reports";
import { z } from "zod";
const month = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/);
const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: Request) {
  if (!(await adminActor(req))) return json(null, 401);
  const params = new URL(req.url).searchParams;
  const client = db();
  try {
    if (params.has("history")) {
      const id = params.get("product"),
        page = Number(params.get("page") || 0);
      if (
        !Number.isInteger(page) ||
        page < 0 ||
        page > 100000 ||
        (id && !/^\d{1,15}$/.test(id))
      )
        return json(null, 400);
      let q = client
        .from("nova_price_history")
        .select("*")
        .order("at_time", { ascending: false })
        .order("id");
      if (id) q = q.eq("product_id", Number(id));
      const { data, error } = await q.range(page * 40, page * 40 + 40);
      if (error) throw error;
      return json(data);
    }
    const selected = month.parse(params.get("month"));
    async function all(table: string, cols: string, key = "id") {
      const rows: any[] = [];
      for (;;) {
        let query = client.from(table).select(cols).order(key);
        if (table === "nova_operations") query = query.order("source");
        if (table === "nova_purchase_costs") query = query.order("product_id");
        const { data, error } = await query.range(
          rows.length,
          rows.length + 499,
        );
        if (error) throw error;
        if (!data.length) return rows;
        rows.push(...data);
      }
    }
    const [a, b, records, goals, suppliers, costs] = await Promise.all([
      all("nova_orders", "id,created_at,status,total,items"),
      all("orders", "id,created_at,status,items"),
      all("nova_operations", "source,order_id,details", "order_id"),
      all("nova_targets", "*", "month"),
      all("nova_suppliers", "id,name"),
      all(
        "nova_purchase_costs",
        "product_id,product_title,supplier_id,purchase_bani,extra_bani",
        "supplier_id",
      ),
    ]);
    return json({
      ...report(
        [
          ...a.map((o) => ({ ...o, orderSource: "nova_orders" })),
          ...b.map((o) => ({ ...o, orderSource: "orders" })),
        ],
        records,
        selected,
      ),
      goals,
      suppliersList: suppliers,
      costs,
    });
  } catch {
    return json(null, 503);
  }
}
export async function POST(req: Request) {
  const actor = await adminActor(req);
  if (!actor) return json(null, 401);
  const parsed = z
    .object({
      month,
      sales: z.number().int().min(0).max(9999999999),
      margin: z.number().int().min(0).max(9999),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(null, 400);
  const { error } = await db()
    .from("nova_targets")
    .upsert(parsed.data, { onConflict: "month" });
  if (error) return json(null, 503);
  await recordAdminAudit(
    actor,
    "target.save",
    "month",
    parsed.data.month,
    parsed.data,
  );
  return json(parsed.data);
}
