import { timingSafeEqual } from "node:crypto";
import { db } from "../../../db";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export async function GET(request: Request) {
  if (!authorized(request)) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });

  const client = db();
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: carts, error } = await client
    .from("nova_abandoned_carts")
    .select("id,name,email,phone,items,email_consent,sms_consent,email_sent_at,sms_sent_at")
    .is("converted_at", null)
    .lte("updated_at", cutoff)
    .or("and(email_consent.eq.true,email_sent_at.is.null),and(sms_consent.eq.true,sms_sent_at.is.null)")
    .limit(100);
  if (error) return Response.json({ error: "Nu s-au putut încărca coșurile." }, { status: 503 });

  const site = (process.env.SITE_URL || "https://novamobil-md.onrender.com").replace(/\/$/, "");
  let emailsSent = 0;
  let smsSent = 0;
  let failed = 0;

  for (const cart of carts || []) {
    const link = `${site}/ro?recover=${encodeURIComponent(cart.id)}`;
    if (cart.email_consent && cart.email && !cart.email_sent_at && process.env.RESEND_API_KEY && process.env.RECOVERY_FROM) {
      const greeting = escapeHtml(cart.name || "");
      const unsubscribe = `${site}/api/abandoned-cart/unsubscribe?id=${encodeURIComponent(cart.id)}`;
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RECOVERY_FROM,
          to: [cart.email],
          subject: "Coșul tău NovaMobil te așteaptă",
          text: `Bună ${cart.name || ""}! Poți reveni la coșul tău aici: ${link}. Dezabonare: ${unsubscribe}`,
          html: `<p>Bună ${greeting}!</p><p>Coșul tău NovaMobil este salvat. Îl poți redeschide aici:</p><p><a href="${link}">Revino la coș</a></p><p><a href="${unsubscribe}">Dezabonează-te de la mementouri</a></p>`,
        }),
      });
      if (response.ok) {
        const { error: updateError } = await client.from("nova_abandoned_carts").update({ email_sent_at: new Date().toISOString() }).eq("id", cart.id);
        if (updateError) failed += 1;
        else emailsSent += 1;
      } else failed += 1;
    }

    const sid = process.env.TWILIO_ACCOUNT_SID;
    const auth = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;
    if (cart.sms_consent && cart.phone && !cart.sms_sent_at && sid && auth && from) {
      const credentials = Buffer.from(`${sid}:${auth}`).toString("base64");
      const body = new URLSearchParams({
        To: cart.phone,
        From: from,
        Body: `NovaMobil: coșul tău este salvat. Revino aici: ${link}. Răspunde STOP pentru dezabonare.`,
      });
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (response.ok) {
        const { error: updateError } = await client.from("nova_abandoned_carts").update({ sms_sent_at: new Date().toISOString() }).eq("id", cart.id);
        if (updateError) failed += 1;
        else smsSent += 1;
      } else failed += 1;
    }
  }
  return Response.json({ processed: carts?.length || 0, emailsSent, smsSent, failed });
}
