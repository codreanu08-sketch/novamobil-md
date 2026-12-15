import { catalog, db } from "../../db";
import { seed, Catalog } from "../../data";
import { timingSafeEqual } from "node:crypto";
export async function POST(req: Request) {
  const key = process.env.ADMIN_TOKEN,
    auth = Buffer.from(req.headers.get("authorization") || "");
  if (
    !key ||
    key.length < 32 ||
    auth.length !== Buffer.byteLength(key) ||
    !timingSafeEqual(auth, Buffer.from(key))
  )
    return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_URL)
    return new Response(null, { status: 503 });
  const { content, id, status } = await req.json();
  if (content) {
    const valid = (v: Catalog) =>
      Object.keys(seed).every((k) => {
        const rows = v[k as keyof Catalog],
          template =
            k === "discounts"
              ? { id: 0, product: 0, percent: 0 }
              : seed[k as keyof Catalog][0];
        return (
          Array.isArray(rows) &&
          new Set(rows.map((x) => x.id)).size === rows.length &&
          rows.every(
            (x) =>
              Number.isSafeInteger(x.id) &&
              Object.entries(template).every(([field, value]) => {
                const y = (x as any)[field];
                return (
                  typeof y === typeof value &&
                  (typeof y === "number"
                    ? Number.isFinite(y)
                    : k === "settings" || y.trim().length > 0)
                );
              }),
          )
        );
      }) &&
      v.banners.length > 0 &&
      v.settings.length === 1 &&
      v.products.every(
        (p) =>
          p.price > 0 &&
          v.categories.some((c) => c.id === p.category) &&
          [p.image, p.detail].every((src) => /^\/[\w.-]+\.webp$/.test(src)),
      ) &&
      v.categories.every((c) => v.products.some((p) => p.category === c.id)) &&
      [...v.banners, ...v.discounts].every((b) =>
        v.products.some((p) => p.id === b.product),
      ) &&
      v.discounts.every((d) => d.percent > 0 && d.percent < 100);
    if (!valid(content)) return new Response(null, { status: 400 });
    const { error } = await db()
      .from("nova_catalog")
      .upsert({ id: 1, content });
    if (error) return new Response(null, { status: 500 });
  }
  if (id && ["Nouă", "Confirmată", "Livrată", "Anulată"].includes(status)) {
    const { error } = await db().from("orders").update({ status }).eq("id", id);
    if (error) return new Response(null, { status: 500 });
  }
  const { data, error } = await db()
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return new Response(null, { status: 500 });
  return Response.json(
    { content: await catalog(), orders: data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
