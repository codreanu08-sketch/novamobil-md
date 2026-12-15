import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "../../../db";

function validSignature(url: string, params: URLSearchParams, signature: string) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token || !signature) return false;
  let payload = url;
  const keys = [...new Set([...params.keys()])].sort();
  for (const key of keys) {
    const values = params.getAll(key).sort();
    for (const value of values) payload += key + value;
  }
  const expected = Buffer.from(createHmac("sha1", token).update(payload).digest("base64"));
  const supplied = Buffer.from(signature);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export async function POST(request: Request) {
  const form = await request.formData();
  const params = new URLSearchParams();
  form.forEach((value, key) => {
    if (typeof value === "string") params.append(key, value);
  });
  const signature = request.headers.get("x-twilio-signature") || "";
  const url = process.env.TWILIO_WEBHOOK_URL || request.url;
  if (!validSignature(url, params, signature)) return new Response(null, { status: 403 });

  const from = String(form.get("From") || "");
  const body = String(form.get("Body") || "").trim().toUpperCase();
  if (/^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT)$/.test(body) && from) {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
      await db()
        .from("nova_abandoned_carts")
        .update({ sms_consent: false })
        .eq("phone", from);
    }
  }
  return new Response("<?xml version=\"1.0\" encoding=\"UTF-8\"?><Response/>", {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}
