import {validGallery} from "../../lib/gallery";
import {validFeatures} from "../../lib/features";
import {validZones} from "../../lib/delivery";
import {validSales} from "../../lib/sales";
import { catalog, db, supabaseUrl } from "../../db";
import { seed, Catalog } from "../../data";
import { adminActor, recordAdminAudit } from "../../lib/admin";

const validMedia = (src: string) => {
  if (/^\/(?!\.\.)[\w./-]+\.(webp|png|jpe?g)$/i.test(src)) return true;
  const base = `${supabaseUrl()}/storage/v1/object/public/novamobil-media/`;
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
    shapes && validZones(value.deliveryZones) &&
    value.products.length > 0 &&
    value.products.every(
      (product) =>
        validGallery(product,src=>!!process.env.SUPABASE_URL&&src.startsWith(supabaseUrl()+"/storage/v1/object/public/novamobil-media/catalog/")&&/^[a-z0-9-]+[.][a-z0-9]+$/i.test(src.split("/catalog/")[1]||"")) &&
        validFeatures(product) && validSales(product,value.products) &&
        product.price > 0 &&
        Number.isSafeInteger(product.stockCount) &&
        product.stockCount >= -1 &&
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

function dbFailure(label: string, error: { code?: string; message?: string }) {
  console.error(`[admin] ${label} failed`, error);
  const detail = (error.message || "eroare Supabase").replace(/[\r\n]/g, " ").slice(0, 240);
  return Response.json(
    { error: `${label} (${error.code || "DB"}): ${detail}` },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  const actor=await adminActor(request);
  if (!actor) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_SECRET_KEY || !process.env.SUPABASE_URL)
    return new Response(null, { status: 503 });

  try {
    const {
      content,
      id,
      orderSource,
      status,
      leadId,
      leadStatus,
      coupon,
      couponDeleteId,
    } = await request.json();
    const client = db();
    if (content) {
      if (!validCatalog(content)) return new Response(null, { status: 400 });
      const { error } = await client
        .from("nova_catalog")
        .upsert({ id: 1, content });
      if (error) return dbFailure("Salvarea catalogului", error);
      await recordAdminAudit(actor, "catalog.update", "catalog", "1", {
        products: content.products.length,
        categories: content.categories.length,
        subcategories: content.subcategories.length,
      });
    }
    if (id && ["Nouă", "Confirmată", "Livrată", "Anulată"].includes(status)) {
      const { error } = orderSource === "nova_orders"
        ? await client.rpc("nova_update_order_status", { p_order_id: id, p_status: status })
        : await client.from("orders").update({ status }).eq("id", id);
      if (error) return dbFailure("Actualizarea comenzii", error);
      await recordAdminAudit(actor, "order.status.update", "order", String(id), {
        status,
        source: orderSource === "nova_orders" ? "nova_orders" : "orders",
      });
    }
    if (
      leadId &&
      ["Nouă", "Contactată", "Rezolvată", "Spam"].includes(leadStatus)
    ) {
      const { error } = await client
        .from("nova_leads")
        .update({ status: leadStatus })
        .eq("id", leadId);
      if (error) return dbFailure("Actualizarea mesajului", error);
      await recordAdminAudit(actor, "lead.status.update", "lead", String(leadId), { status: leadStatus });
    }
    if (couponDeleteId) {
      const { error } = await client.from("nova_coupons").delete().eq("id", couponDeleteId);
      if (error) return dbFailure("Ștergerea cuponului", error);
      await recordAdminAudit(actor, "coupon.delete", "coupon", String(couponDeleteId));
    }
    if (coupon) {
      const code = String(coupon.code || "").trim().toUpperCase();
      const percent = Number(coupon.discount_percent);
      const minTotal = Number(coupon.min_total || 0);
      const maxUses = coupon.max_uses === "" || coupon.max_uses == null
        ? null
        : Number(coupon.max_uses);
      const expiresAt = coupon.expires_at || null;
      if (
        !/^[A-Z0-9_-]{3,32}$/.test(code) ||
        !Number.isInteger(percent) || percent < 1 || percent > 80 ||
        !Number.isFinite(minTotal) || minTotal < 0 ||
        (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) ||
        (expiresAt !== null && !Number.isFinite(Date.parse(expiresAt)))
      ) return Response.json({ error: "Verifică codul și limitele cuponului." }, { status: 400 });
      const values = {
        code,
        discount_percent: percent,
        min_total: minTotal,
        max_uses: maxUses,
        expires_at: expiresAt,
        active: coupon.active === true,
      };
      const query = coupon.id
        ? client.from("nova_coupons").update(values).eq("id", coupon.id)
        : client.from("nova_coupons").insert(values);
      const { error } = await query;
      if (error) return dbFailure("Salvarea cuponului", error);
      await recordAdminAudit(actor, coupon.id ? "coupon.update" : "coupon.create", "coupon", String(coupon.id || code), {
        discountPercent: percent,
        maxUses,
      });
    }

    const [newOrders, legacyOrders, leads, analytics, coupons, abandonedCarts, currentCatalog] = await Promise.all([
      client.from("nova_orders").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("orders").select("*").order("created_at", { ascending: false }).limit(500),
      client.from("nova_leads").select("*").order("created_at", { ascending: false }).limit(500),
      client.rpc("nova_analytics_summary", { p_days: 30 }),
      client.from("nova_coupons").select("*").order("created_at", { ascending: false }),
      client.from("nova_abandoned_carts").select("id,name,email,phone,items,updated_at,email_consent,sms_consent,email_sent_at,sms_sent_at,converted_at").order("updated_at", { ascending: false }).limit(500),
      catalog(),
    ]);
    const failedQuery = [
      ["Comenzi noi", newOrders.error],
      ["Comenzi existente", legacyOrders.error],
      ["Mesaje", leads.error],
      ["Statistici", analytics.error],
      ["Cupoane", coupons.error],
      ["Coșuri abandonate", abandonedCarts.error],
    ].find(([, error]) => error);
    if (failedQuery) {
      const [label, error] = failedQuery as [string, { code?: string; message?: string }];
      return Response.json(
        { error: `${label}: ${error.code || "DB"} ${error.message || "Rulează schema.sql în Supabase."}` },
        { status: 503 },
      );
    }

    return Response.json(
      {
        content: currentCatalog,
        orders: [
          ...(newOrders.data || []).map((row) => ({ ...row, orderSource: "nova_orders" })),
          ...(legacyOrders.data || []).map((row) => ({ ...row, orderSource: "orders" })),
        ].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 500),
        leads: leads.data,
        analytics: analytics.data,
        coupons: coupons.data,
        abandonedCarts: abandonedCarts.data,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[admin] request failed", error);
    const detail =
      error instanceof Error
        ? error.message
        : error && typeof error === "object"
          ? [
              (error as any).code,
              (error as any).message,
              (error as any).details,
              (error as any).hint,
            ]
              .filter(Boolean)
              .join(" · ") || JSON.stringify(error)
          : String(error);
    return Response.json(
      {
        error: `Cererea admin nu a putut fi procesată: ${detail.replace(/[\r\n]/g, " ").slice(0, 240)}`,
      },
      { status: 500 },
    );
  }
}
