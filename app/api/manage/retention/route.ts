import { db } from "../../../db";
import { adminActor } from "../../../lib/admin";

export async function POST(request: Request) {
  const actor=await adminActor(request);
  if (!actor) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });
  try {
    const body = await request.json();
    const analyticsDays = Number(body.analyticsDays);
    const resolvedLeadDays = Number(body.resolvedLeadDays);
    const cartDays = Number(body.cartDays);
    if (
      !Number.isInteger(analyticsDays) || analyticsDays < 30 || analyticsDays > 730 ||
      !Number.isInteger(resolvedLeadDays) || resolvedLeadDays < 30 || resolvedLeadDays > 3650 ||
      !Number.isInteger(cartDays) || cartDays < 7 || cartDays > 365 ||
      body.confirm !== "PURGE_OLD_DATA"
    ) return Response.json({ error: "Confirmarea sau perioada de retenție este invalidă." }, { status: 400 });

    const { data, error } = await db().rpc("nova_purge_old_data", {
      p_analytics_days: analyticsDays,
      p_resolved_lead_days: resolvedLeadDays,
      p_cart_days: cartDays,
    });
    if (error) return Response.json({ error: "Rulează schema.sql înainte de ștergerea automată." }, { status: 503 });
    return Response.json({ deleted: data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 400 });
  }
}
