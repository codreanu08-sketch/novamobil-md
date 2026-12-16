import { z } from "zod";
import { adminActor, recordAdminAudit } from "../../../lib/admin";
import { db } from "../../../db";

const amount = z.number().int().min(0).max(9999999999);
const input = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("supplier"),
      id: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(150),
      contact: z.string().trim().max(250),
      representative: z.string().trim().max(150).optional(),
      contract_ref: z.string().trim().max(150).optional(),
      terms: z.string().trim().max(3000).optional(),
      lead_days: z.number().int().min(0).max(3650).nullable(),
    })
    .strict(),
  z
    .object({
      action: z.literal("costs"),
      supplier_id: z.string().uuid(),
      rows: z
        .array(
          z
            .object({
              product_id: z.number().int().nonnegative(),
              product_title: z.string().min(1),
              purchase_bani: amount.min(1),
              extra_bani: amount,
              transport_bani: amount.default(0),
              assembly_bani: amount.default(0),
              ads_bani: amount.default(0),
            })
            .strict()
            .refine(
              (r) =>
                r.transport_bani + r.assembly_bani + r.ads_bani <= r.extra_bani,
            ),
        )
        .min(1)
        .max(5000),
    })
    .strict(),
]);
function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function GET(req: Request) {
  if (!(await adminActor(req))) return json({ error: "Acces refuzat." }, 401);
  try {
    const client = db();
    async function load(table: string) {
      const rows: any[] = [];
      while (true) {
        let q = client.from(table).select("*");
        q =
          table === "nova_suppliers"
            ? q.order("id")
            : q.order("supplier_id").order("product_id");
        const { data, error } = await q.range(rows.length, rows.length + 499);
        if (error) throw error;
        if (!data?.length) return rows;
        rows.push(...data);
      }
    }
    const [suppliers, costs] = await Promise.all([
      load("nova_suppliers"),
      load("nova_purchase_costs"),
    ]);
    return json({ suppliers, costs });
  } catch {
    return json({ error: "Nu am putut citi datele furnizorilor." }, 503);
  }
}
export async function POST(req: Request) {
  const actor = await adminActor(req);
  if (!actor) return json({ error: "Acces refuzat." }, 401);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return json({ error: "Verifică datele și valorile în MDL." }, 400);
  const body = parsed.data,
    updated_at = new Date().toISOString();
  try {
    const client = db();
    if (body.action === "supplier") {
      const { id, name, contact, lead_days } = body;
      const fields = {
        name,
        contact,
        lead_days,
        representative: body.representative,
        contract_ref: body.contract_ref,
        terms: body.terms,
        updated_at,
      };
      const table = client.from("nova_suppliers");
      const { data, error } = await (
        id ? table.update(fields).eq("id", id) : table.insert(fields)
      )
        .select("id")
        .single();
      if (error?.code === "23505")
        return json({ error: "Acest furnizor există deja." }, 409);
      if (error) throw error;
      await recordAdminAudit(actor, "supplier.save", "supplier", data.id);
      return json({ id: data.id });
    }
    const { data, error } = await client
      .from("nova_catalog")
      .select("content")
      .eq("id", 1)
      .single();
    if (error) throw error;
    const titles = new Map(
      data.content.products.map((p: any) => [p.id, p.title]),
    );
    const ids = new Set(body.rows.map((r) => r.product_id));
    if (
      ids.size !== body.rows.length ||
      body.rows.some((r) => titles.get(r.product_id) !== r.product_title)
    )
      return json(
        {
          error:
            "ID duplicat sau produs nesalvat. Salvează catalogul și reîncarcă pagina.",
        },
        409,
      );
    const rows = body.rows.map((row) => ({
      ...row,
      supplier_id: body.supplier_id,
      updated_at,
    }));
    const result = await client
      .from("nova_purchase_costs")
      .upsert(rows, { onConflict: "supplier_id,product_id" });
    if (result.error) throw result.error;
    await recordAdminAudit(actor, "costs.save", "supplier", body.supplier_id, {
      count: rows.length,
    });
    return json({ count: rows.length });
  } catch {
    return json(
      { error: "Nu am putut salva datele. Verifică furnizorul și conexiunea." },
      503,
    );
  }
}
