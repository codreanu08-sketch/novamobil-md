type Summary = { orderNumber: string; units: number; total: number };
function credentials() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chat = process.env.TELEGRAM_CHAT_ID?.trim();
  return token &&
    /^\d+:[\w-]+$/.test(token) &&
    chat &&
    /^-?[1-9]\d*$/.test(chat)
    ? { token, chat }
    : null;
}
export function alertStatus() {
  if (!credentials()) return "missing";
  return process.env.PUBLIC_DEMO === "true" ||
    process.env.PUBLIC_SITE !== "true"
    ? "paused"
    : "configured";
}
export async function notifyOrder({ orderNumber, units, total }: Summary) {
  if (alertStatus() !== "configured") return "disabled";
  const auth = credentials();
  if (
    !auth ||
    !orderNumber ||
    !Number.isFinite(total) ||
    !Number.isInteger(units) ||
    units < 1
  )
    return "invalid";
  try {
    const response = await fetch(
      "https://api.telegram.org/bot" + auth.token + "/sendMessage",
      {
        method: "POST",
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(4500),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: auth.chat,
          text: [
            "NovaMobil.md · Comandă nouă #" + orderNumber,
            "Bucăți: " + units,
            "Total produse: " +
              total.toLocaleString("ro-MD", { maximumFractionDigits: 2 }) +
              " MDL",
          ].join("\n"),
        }),
      },
    );
    if (response.ok && (await response.json()).ok === true) return "sent";
  } catch {}
  console.warn("[orders] Telegram indisponibil. Verifică panoul de comenzi.");
  return "failed";
}
