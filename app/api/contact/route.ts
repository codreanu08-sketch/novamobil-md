import { db } from "../../db";

export async function POST(request: Request) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return Response.json({ error: "Contactele nu sunt configurate." }, { status: 503 });

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const productId = Number.isSafeInteger(body.productId) ? body.productId : null;

    if (body.website) return Response.json({ ok: true });
    if (
      !body.consent ||
      name.length < 2 || name.length > 100 ||
      phone.length > 40 || email.length > 254 ||
      message.length < 5 || message.length > 3000 ||
      (!phone && !email) ||
      (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    )
      return Response.json({ error: "Verifică datele și acordul de contact." }, { status: 400 });

    const { error } = await db().from("nova_leads").insert({
      name,
      phone,
      email,
      message,
      product_id: productId,
      consent: true,
    });
    if (error) return Response.json({ error: "Mesajul nu a putut fi salvat." }, { status: 503 });
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Cerere invalidă." }, { status: 400 });
  }
}
