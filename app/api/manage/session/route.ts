import { db } from "../../../db";

export async function POST(request: Request) {
  const deny = () => new Response(null, { status: 401 });
  if (
    process.env.ADMIN_AUTH_MODE !== "supabase" ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return deny();
  try {
    const { email, password } = await request.json();
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      password.length > 1024
    )
      return deny();
    const client = db();
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session) return deny();
    // Separate service client so that the signed-in user's RLS context is not used.
    const admin = await db()
      .from("nova_admin_users")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("is_active", true)
      .maybeSingle();
    if (admin.error || admin.data?.role !== "super_admin") return deny();
    return Response.json(
      { access: data.session.access_token },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return deny();
  }
}
