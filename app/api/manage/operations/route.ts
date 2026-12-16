import { adminActor, recordAdminAudit } from "../../../lib/admin";
import { db } from "../../../db";
import { payload, totals, today, type Receipt } from "../../../lib/operations";
const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => json({ error }, status);
export async function GET(req: Request) {
  if (!(await adminActor(req))) return fail("Acces refuzat", 401);
  const client = db();
  async function all(table: string, cols: string, key: string) {
    const rows: any[] = [];
    for (;;) {
      let q = client.from(table).select(cols).order(key);
      if (table === "nova_operations") q = q.order("source");
      if (table === "nova_purchase_costs") q = q.order("product_id");
      const { data, error } = await q.range(rows.length, rows.length + 499);
      if (error) throw error;
      if (!data.length) return rows;
      rows.push(...data);
    }
  }
  try {
    const [records, suppliers, costs] = await Promise.all([
      all("nova_operations", "*", "order_id"),
      all("nova_suppliers", "id,name", "id"),
      all(
        "nova_purchase_costs",
        "product_id,supplier_id,purchase_bani,product_title",
        "supplier_id",
      ),
    ]);
    return json({ records, suppliers, costs });
  } catch {
    return fail("Datele interne nu sunt disponibile.", 503);
  }
}
export async function POST(req: Request) {
  const actor = await adminActor(req);
  if (!actor) return fail("Acces refuzat", 401);
  const parsed = payload.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail("Verifică sumele, furnizorii, echipa și intervalul orar.");
  const { source, order_id, version, details, payment } = parsed.data;
  const client = db();
  const [order, existing] = await Promise.all([
    client.from(source).select("*").eq("id", order_id).single(),
    client
      .from("nova_operations")
      .select("*")
      .match({ source, order_id })
      .maybeSingle(),
  ]);
  if (order.error || existing.error)
    return fail("Comanda nu poate fi citită.", 409);
  if ((existing.data?.version ?? 0) !== version)
    return fail("Fișa a fost modificată. Reîncarcă datele.", 409);
  const ids = [...new Set(details.purchases.map((p) => p.supplier))];
  if (ids.length) {
    const check = await client
      .from("nova_suppliers")
      .select("id")
      .in("id", ids);
    if (check.data?.length !== ids.length) return fail("Furnizor necunoscut.");
  }
  const receipts: Receipt[] = existing.data?.receipts || [];
  const before = totals(order.data, details, receipts);
  if (payment) {
    if (payment.date > today()) return fail("Data plății este în viitor.");
    if (
      payment.kind === "Restituire"
        ? payment.amount > before.paid
        : before.balance === null || payment.amount > before.balance
    )
      return fail("Suma depășește soldul disponibil.");
    receipts.push(payment);
  }
  if (order.data.status === "Anulată" && details.day)
    return fail("Eliberează intervalul comenzii anulate.");
  const row = {
    source,
    order_id,
    details,
    version: version + 1,
    receipts,
    updated_at: new Date().toISOString(),
  };
  const table = client.from("nova_operations");
  const result = await (
    version
      ? table.update(row).match({ source, order_id, version })
      : table.insert(row)
  )
    .select("*")
    .single();
  if (result.error)
    return fail(
      result.error.code === "23P01"
        ? "Echipa are deja o programare în acest interval."
        : "Conflict la salvare. Reîncarcă datele.",
      409,
    );
  await recordAdminAudit(actor, "operations.save", "order", order_id, {
    source,
    version: row.version,
    payment: payment?.kind || null,
  });
  return json(result.data);
}
