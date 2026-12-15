import { timingSafeEqual } from "node:crypto";
import { db } from "../db";

// These endpoints expose the entire catalog and customer exports.
// Restricted roles must never receive these combined responses.
export async function adminActor(request: Request): Promise<string | null> {
  if (process.env.ADMIN_AUTH_MODE === "supabase") {
    const header = request.headers.get("authorization") || "";
    if (!header.startsWith("Bearer ")) return null;
    try {
      const client = db();
      const { data, error } = await client.auth.getUser(header.slice(7));
      if (error || !data.user) return null;
      const result = await client
        .from("nova_admin_users")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("is_active", true)
        .maybeSingle();
      return !result.error && result.data?.role === "super_admin"
        ? data.user.id
        : null;
    } catch {
      return null;
    }
  }
  if (process.env.ADMIN_AUTH_MODE && process.env.ADMIN_AUTH_MODE !== "legacy")
    return null;
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 32) return null;

  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const secret = Buffer.from(expected);
  return supplied.length === secret.length && timingSafeEqual(supplied, secret)
    ? "legacy"
    : null;
}

export async function recordAdminAudit(
  actor: string,
  action: string,
  entity: string,
  entityId: string,
  metadata: Record<string, string | number | boolean | null> = {},
) {
  try {
    const { error } = await db()
      .from("nova_admin_audit_logs")
      .insert({
        actor_user_id: actor === "legacy" ? null : actor,
        actor_type: actor === "legacy" ? "shared_token" : "user",
        action,
        entity,
        entity_id: entityId,
        metadata,
      });
    if (error)
      console.warn(
        "[admin audit] migration unavailable or insert failed",
        error.code,
      );
  } catch (error) {
    console.warn("[admin audit] logging skipped", error);
  }
}
