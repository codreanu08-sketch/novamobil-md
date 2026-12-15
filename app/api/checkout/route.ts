import { db, catalog } from "../../db";
import { checkoutRequestSchema } from "../../lib/schemas";

const requests = new Map<string, { started: number; count: number }>();

function limited(request: Request) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const current = requests.get(address);
  if (!current || now - current.started > 5 * 60_000) {
    requests.set(address, { started: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > 8;
}

export async function POST(request: Request) {
  if (limited(request))
    return Response.json({ error: "Prea multe încercări. Încearcă peste câteva minute." }, { status: 429 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return Response.json({ error: "Checkout-ul nu este configurat încă." }, { status: 503 });

  try {
    const parsed = checkoutRequestSchema.safeParse(await request.json());
    if (!parsed.success)
      return Response.json({ error: "Verifică datele comenzii și acordul privind prelucrarea solicitării." }, { status: 400 });
    const body = parsed.data;
    if (body.website) return Response.json({ ok: true, orderNumber: "" });
    const { name, phone, email, city, address, notes, items } = body;
    const couponCode = body.couponCode.toUpperCase();

    await catalog();
    const { data, error } = await db().rpc("nova_place_order", {
      p_name: name,
      p_phone: phone,
      p_email: email,
      p_city: city,
      p_address: address,
      p_notes: notes,
      p_items: items,
      p_privacy_notice: true,
      p_coupon_code: couponCode || null,
      p_cart_id: body.cartId || null,
    });
    if (error) {
      const message = error.message || "";
      if (message.includes("INVALID_COUPON"))
        return Response.json({ error: "Codul promoțional nu este valid sau nu mai poate fi folosit." }, { status: 400 });
      if (message.includes("OUT_OF_STOCK"))
        return Response.json({ error: "Stoc insuficient pentru unul dintre produse." }, { status: 409 });
      if (message.includes("INVALID_VARIANT") || message.includes("PRODUCT_NOT_FOUND"))
        return Response.json({ error: "Un produs sau o variantă din coș nu mai este disponibilă." }, { status: 409 });
      return Response.json({ error: "Comanda nu a putut fi salvată. Încearcă din nou." }, { status: 503 });
    }
    return Response.json(data, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[checkout] request failed", error);
    return Response.json({ error: "Checkout indisponibil. Verifică configurația Supabase și încearcă din nou." }, { status: 503 });
  }
}
