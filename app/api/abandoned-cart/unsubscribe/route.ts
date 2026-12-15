import { db } from "../../../db";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!uuid.test(id) || !process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response("Link invalid.", { status: 400 });
  const { error } = await db()
    .from("nova_abandoned_carts")
    .update({ email_consent: false })
    .eq("id", id);
  if (error) return new Response("Nu am putut actualiza preferința.", { status: 503 });
  return new Response("Te-ai dezabonat de la mementourile NovaMobil.", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
