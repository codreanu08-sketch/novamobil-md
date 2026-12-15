import { db, catalog } from "../../db";

const requests = new Map<string, { started: number; count: number }>();
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
    const body = await request.json();
    if (body.website) return Response.json({ ok: true, orderNumber: "" });
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim() : "";
    const couponCode = typeof body.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";
    const items = Array.isArray(body.items)
      ? body.items.map((line: any) => ({
          id: line.id,
          size: line.size,
          color: line.color,
          quantity: line.quantity,
        }))
      : null;

    if (
      !body.privacyNoticeAck || name.length < 2 || name.length > 100 ||
      phone.length < 5 || phone.length > 40 ||
      email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
      city.length < 2 || city.length > 100 || address.length > 300 || notes.length > 1000 ||
      !items || items.length < 1 || items.length > 30 ||
      items.some((line: any) =>
        !Number.isSafeInteger(line.id) ||
        typeof line.size !== "string" || line.size.length > 80 ||
        typeof line.color !== "string" || line.color.length > 80 ||
        !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10
      ) ||
      (body.cartId && !uuid.test(body.cartId)) ||
      couponCode.length > 32
    )
      return Response.json({ error: "Verifică datele comenzii și acordul privind prelucrarea solicitării." }, { status: 400 });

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
  } catch {
    return Response.json({ error: "Cerere invalidă." }, { status: 400 });
  }
}
