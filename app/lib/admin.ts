import { timingSafeEqual } from "node:crypto";

export function isAdminRequest(request: Request) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected || expected.length < 32) return false;

  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const secret = Buffer.from(expected);
  return supplied.length === secret.length && timingSafeEqual(supplied, secret);
}
