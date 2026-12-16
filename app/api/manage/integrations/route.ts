import { adminActor } from "../../../lib/admin";
import { alertStatus } from "../../../lib/orderAlerts";
export async function GET(req: Request) {
  if (!(await adminActor(req))) return new Response(null, { status: 401 });
  return Response.json(
    {
      telegram: alertStatus(),
      individual: process.env.ADMIN_AUTH_MODE === "supabase",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
