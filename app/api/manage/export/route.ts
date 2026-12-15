import { db, catalog } from "../../../db";
import { adminActor } from "../../../lib/admin";

async function allRows(table: string) {
  const rows: any[] = [];
  const orderColumn =
    table === "nova_analytics_sessions"
      ? "started_at"
      : table === "nova_analytics_events"
        ? "occurred_at"
        : "created_at";
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db()
      .from(table)
      .select("*")
      .order(orderColumn, { ascending: true })
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < 1000) return rows;
  }
}

export async function GET(request: Request) {
  const actor=await adminActor(request);
  if (!actor) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });

  try {
    const [orders, legacyOrders, leads, carts, coupons, sessions, events, content] = await Promise.all([
      allRows("nova_orders"),
      allRows("orders"),
      allRows("nova_leads"),
      allRows("nova_abandoned_carts"),
      allRows("nova_coupons"),
      allRows("nova_analytics_sessions"),
      allRows("nova_analytics_events"),
      catalog(),
    ]);
    const payload = JSON.stringify({
      exportedAt: new Date().toISOString(),
      catalog: content,
      orders,
      legacyOrders,
      leads,
      abandonedCarts: carts,
      coupons,
      analytics: { sessions, events },
    });
    return new Response(payload, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="novamobil-export-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store, private",
      },
    });
  } catch {
    return Response.json({ error: "Exportul nu a putut fi generat." }, { status: 503 });
  }
}
