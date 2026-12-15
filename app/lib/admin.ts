import { timingSafeEqual } from "node:crypto";
import { db } from "../db";

export function isAdminRequest(request: Request) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 32) return false;

  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const secret = Buffer.from(expected);
  return supplied.length === secret.length && timingSafeEqual(supplied, secret);
}

export async function recordAdminAudit(
  action: string,
  entity: string,
  entityId: string,
  metadata: Record<string, string | number | boolean | null> = {},
) {
  try {
    const { error } = await db().from("nova_admin_audit_logs").insert({
      actor_user_id: null,
      actor_type: "shared_token",
      action,
      entity,
      entity_id: entityId,
      metadata,
    });
    if (error) console.warn("[admin audit] migration unavailable or insert failed", error.code);
  } catch (error) {
    console.warn("[admin audit] logging skipped", error);
  }
}
