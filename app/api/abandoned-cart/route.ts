import { catalog, db } from "../../db";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!uuid.test(id)) return new Response(null, { status: 400 });
  const { data, error } = await db()
    .from("nova_abandoned_carts")
    .select("items,converted_at")
    .eq("id", id)
    .or("email_consent.eq.true,sms_consent.eq.true")
    .is("converted_at", null)
    .maybeSingle();
  if (error || !data) return new Response(null, { status: 404 });
  return Response.json({ items: data.items }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return Response.json({ error: "Recuperarea coșului nu este configurată." }, { status: 503 });

  try {
    const body = await request.json();
    if (!uuid.test(body.cartId || "")) return new Response(null, { status: 400 });
    if (body.website) return Response.json({ ok: true });
    const emailConsent = body.emailConsent === true;
    const smsConsent = body.smsConsent === true;
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) : "";
    if (
      (!emailConsent && !smsConsent) ||
      (emailConsent && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
      (smsConsent && !/^\+[1-9]\d{7,14}$/.test(phone)) ||
      !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30
    ) return Response.json({ error: "Consimțământul și datele pentru recuperare sunt incomplete." }, { status: 400 });

    const content = await catalog();
    const items = body.items.map((line: any) => {
      const product = content.products.find((row) => row.id === line.id);
      if (
        !product || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10 ||
        !product.sizes.split(";").includes(line.size) ||
        !product.colors.split(";").includes(line.color)
      ) throw new Error("INVALID_CART");
      return { id: product.id, size: line.size, color: line.color, quantity: line.quantity };
    });

    const { error } = await db().from("nova_abandoned_carts").upsert(
      {
        id: body.cartId,
        name,
        email: emailConsent ? email : "",
        phone: smsConsent ? phone : "",
        items,
        email_consent: emailConsent,
        sms_consent: smsConsent,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
    if (error) return Response.json({ error: "Coșul nu a putut fi salvat." }, { status: 503 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Coșul sau variantele produselor nu sunt valide." }, { status: 400 });
  }
}
