import { db } from "../../db";
import { contactRequestSchema } from "../../lib/schemas";

export async function POST(request: Request) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return Response.json({ error: "Contactele nu sunt configurate." }, { status: 503 });

  try {
    const parsed = contactRequestSchema.safeParse(await request.json());
    if (!parsed.success)
      return Response.json({ error: "Verifică datele și acordul de contact." }, { status: 400 });
    const { name, phone, email, message, productId } = parsed.data;
    if (parsed.data.website) return Response.json({ ok: true });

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
  } catch (error) {
    console.error("[contact] request failed", error);
    return Response.json({ error: "Mesajul nu a putut fi salvat. Încearcă mai târziu." }, { status: 503 });
  }
}
