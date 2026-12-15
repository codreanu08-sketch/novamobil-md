import { catalog, db } from "../../db";
import { seed, Catalog } from "../../data";
import { isAdminRequest } from "../../lib/admin";

const validMedia = (src: string) => {
  if (/^\/(?!\.\.)[\w./-]+\.(webp|png|jpe?g)$/i.test(src)) return true;
  const base = `${process.env.SUPABASE_URL?.replace(/\/$/, "")}/storage/v1/object/public/novamobil-media/`;
  return !!process.env.SUPABASE_URL && src.startsWith(base);
};

function validCatalog(value: Catalog) {
  const typed = value as any;
  const shapes = Object.keys(seed).every((key) => {
    const rows = typed[key];
    const template = (seed as any)[key][0];
    return (
      Array.isArray(rows) &&
      (!template || rows.every((row: any) =>
        Object.entries(template).every(([field, sample]) => {
          const current = row[field];
          return (
            typeof current === typeof sample &&
            (typeof sample === "number"
              ? Number.isFinite(current)
              : typeof current === "string" &&
                (key === "settings" || current.trim().length > 0))
          );
        }),
      )) &&
      new Set(rows.map((row: any) => row.id)).size === rows.length &&
      rows.every((row: any) => Number.isSafeInteger(row.id))
    );
  });
  return (
    shapes &&
    value.products.length > 0 &&
    value.products.every(
      (product) =>
        product.price > 0 &&
        value.categories.some((category) => category.id === product.category) &&
        value.subcategories.some(
          (subcategory) =>
            subcategory.id === product.subcategory &&
            subcategory.category === product.category,
        ) &&
        [product.image, product.detail].every(validMedia),
    ) &&
    value.categories.every((category) => validMedia(category.menuImage)) &&
    value.subcategories.every((subcategory) =>
      value.categories.some((category) => category.id === subcategory.category),
    ) &&
    value.banners.length > 0 &&
    value.banners.every((banner) =>
      value.products.some((product) => product.id === banner.product),
    ) &&
    value.discounts.every(
      (discount) =>
        discount.percent > 0 &&
        discount.percent < 100 &&
        value.products.some((product) => product.id === discount.product),
    ) &&
    value.settings.length === 1
  );
}

export async function POST(request: Request) {
  if (!isAdminRequest(request)) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_URL)
    return new Response(null, { status: 503 });

  try {
    const { content, id, status, leadId, leadStatus } = await request.json();
    const client = db();
    if (content) {
      if (!validCatalog(content)) return new Response(null, { status: 400 });
      const { error } = await client
        .from("nova_catalog")
        .upsert({ id: 1, content });
      if (error) return new Response(null, { status: 500 });
    }
    if (id && ["Nouă", "Confirmată", "Livrată", "Anulată"].includes(status)) {
      const { error } = await client.from("orders").update({ status }).eq("id", id);
      if (error) return new Response(null, { status: 500 });
    }
    if (
      leadId &&
      ["Nouă", "Contactată", "Rezolvată", "Spam"].includes(leadStatus)
    ) {
      const { error } = await client
        .from("nova_leads")
        .update({ status: leadStatus })
        .eq("id", leadId);
      if (error) return new Response(null, { status: 500 });
    }

    const [orders, leads, analytics, currentCatalog] = await Promise.all([
      client.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("nova_leads").select("*").order("created_at", { ascending: false }).limit(500),
      client.rpc("nova_analytics_summary", { p_days: 30 }),
      catalog(),
    ]);
    if (orders.error || leads.error || analytics.error)
      return Response.json(
        { error: "Rulează schema.sql în Supabase și verifică tabelele necesare." },
        { status: 503 },
      );

    return Response.json(
      {
        content: currentCatalog,
        orders: orders.data,
        leads: leads.data,
        analytics: analytics.data,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response(null, { status: 400 });
  }
}
