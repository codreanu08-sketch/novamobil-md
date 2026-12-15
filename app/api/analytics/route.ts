import { db } from "../../db";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const eventTypes = new Set(["page_view", "product_view", "heartbeat"]);

export async function POST(request: Request) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });

  try {
    const body = await request.json();
    const { sessionId, visitorId, type, productId, path, durationSeconds } = body;
    if (
      !uuid.test(sessionId || "") ||
      !uuid.test(visitorId || "") ||
      !eventTypes.has(type) ||
      (type === "product_view" && !Number.isSafeInteger(productId))
    )
      return new Response(null, { status: 400 });

    const safePath =
      typeof path === "string" && path.startsWith("/")
        ? path.split(/[?#]/, 1)[0].slice(0, 200)
        : "/";
    const duration = Number.isSafeInteger(durationSeconds)
      ? Math.min(30, Math.max(0, durationSeconds))
      : 0;
    const { error } = await db().rpc("nova_record_analytics", {
      p_session_id: sessionId,
      p_visitor_id: visitorId,
      p_event_type: type,
      p_product_id: type === "product_view" ? productId : null,
      p_path: safePath,
      p_duration_seconds: duration,
    });
    if (error) return new Response(null, { status: 503 });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
