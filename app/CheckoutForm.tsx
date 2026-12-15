"use client";
import { useEffect, useState } from "react";

type CartLine = { id: number; size: string; color: string; n: number };

export default function CheckoutForm({
  cart,
  estimatedTotal,
  lang,
  onComplete,
}: {
  cart: CartLine[];
  estimatedTotal: number;
  lang: string;
  onComplete: () => void;
}) {
  const ru = lang === "ru";
  const [values, setValues] = useState({ name: "", phone: "", email: "", city: "", address: "", notes: "" });
  const [couponCode, setCouponCode] = useState("");
  const [privacyNoticeAck, setPrivacyNoticeAck] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [smsConsent, setSmsConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  function cartId() {
    let id = localStorage.getItem("nova-cart-id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("nova-cart-id", id);
    }
    return id;
  }
  async function saveRecoveryContact() {
    const emailOk = emailConsent && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
    const smsOk = smsConsent && /^\+[1-9]\d{7,14}$/.test(values.phone);
    if (!cart.length || (!emailOk && !smsOk)) return;
    await fetch("/api/abandoned-cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cartId: cartId(),
        name: values.name,
        email: values.email,
        phone: values.phone,
        emailConsent: emailOk,
        smsConsent: smsOk,
        items: cart.map((line) => ({ id: line.id, size: line.size, color: line.color, quantity: line.n })),
      }),
    }).catch(() => {});
  }

  useEffect(() => {
    if (!emailConsent && !smsConsent) return;
    const timer = window.setTimeout(() => void saveRecoveryContact(), 900);
    return () => window.clearTimeout(timer);
  }, [cart, emailConsent, smsConsent, values.email, values.name, values.phone]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage(ru ? "Отправка заказа…" : "Se trimite comanda…");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          privacyNoticeAck,
          couponCode,
          items: cart.map((line) => ({ id: line.id, size: line.size, color: line.color, quantity: line.n })),
          cartId: localStorage.getItem("nova-cart-id"),
          website: "",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error);
      setMessage(
        ru
          ? `Заказ ${result.orderNumber} принят. Мы подтвердим его по телефону. Итого: ${result.total} MDL.`
          : `Comanda ${result.orderNumber} a fost înregistrată. O confirmăm telefonic. Total: ${result.total} MDL.`,
      );
      localStorage.removeItem("nova-cart-id");
      onComplete();
    } catch (error) {
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : ru
            ? "Не удалось оформить заказ. Попробуйте позже."
            : "Comanda nu a putut fi trimisă. Încearcă mai târziu.",
      );
    } finally {
      setSending(false);
    }
  }

  if (message.includes("a fost înregistrată") || message.includes("принят"))
    return <p className="checkout-result" role="status">{message}</p>;

  return (
    <form className="checkout-form" onSubmit={submit}>
      <h3>{ru ? "Оформление заказа" : "Date pentru comandă"}</h3>
      <p>{ru ? "Оплаты онлайн нет; заказ подтвердим по телефону." : "Plata online nu este activă; confirmăm comanda telefonic."}</p>
      <p className="checkout-estimate">
        {ru ? "Ориентировочная сумма без промокода:" : "Subtotal estimat, înainte de cupon:"} <strong>{estimatedTotal.toLocaleString("fr-FR")} MDL</strong>
      </p>
      {(["name", "phone", "email", "city", "address", "notes"] as const).map((field) => (
        <label key={field}>
          {({
            name: ru ? "Имя" : "Nume",
            phone: ru ? "Телефон" : "Telefon",
            email: "Email",
            city: ru ? "Город" : "Localitate",
            address: ru ? "Адрес (необязательно)" : "Adresă (opțional)",
            notes: ru ? "Комментарий (необязательно)" : "Notă (opțional)",
          })[field]}
          {field === "notes" ? (
            <textarea
              maxLength={1000}
              rows={2}
              value={values[field]}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
            />
          ) : (
            <input name={field}
              type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
              required={["name", "phone", "city"].includes(field)}
              maxLength={field === "address" ? 300 : field === "email" ? 254 : 100}
              autoComplete={field === "name" ? "name" : field === "phone" ? "tel" : field === "email" ? "email" : ""}
              value={values[field]}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
              onBlur={() => void saveRecoveryContact()}
            />
          )}
        </label>
      ))}
      <label>
        {ru ? "Промокод" : "Cod promoțional"}
        <input value={couponCode} maxLength={32} onChange={(event) => setCouponCode(event.target.value.toUpperCase())} />
      </label>
      <label className="checkout-consent">
        <input type="checkbox" required checked={privacyNoticeAck} onChange={(event) => setPrivacyNoticeAck(event.target.checked)} />
        {ru ? "Я прочитал(а) уведомление о данных заказа и согласен(на) на их обработку для подтверждения заказа." : "Am citit informarea privind datele comenzii și sunt de acord cu folosirea lor pentru confirmarea comenzii."}
      </label>
      <fieldset className="recovery-consents">
        <legend>{ru ? "Напоминание о корзине (необязательно)" : "Memento pentru coș (opțional)"}</legend>
        <label className="checkout-consent">
          <input type="checkbox" checked={emailConsent} onChange={(event) => setEmailConsent(event.target.checked)} />
          {ru ? "Разрешаю одно письмо-напоминание." : "Accept un singur memento prin email."}
        </label>
        <label className="checkout-consent">
          <input type="checkbox" checked={smsConsent} onChange={(event) => setSmsConsent(event.target.checked)} />
          {ru ? "Разрешаю одно SMS-напоминание на номер в формате +373…" : "Accept un singur SMS de reamintire (telefon în format +373…)."}
        </label>
      </fieldset>
      <label className="contact-honeypot" aria-hidden="true">
        Website<input tabIndex={-1} autoComplete="off" />
      </label>
      <button className="green" disabled={sending || cart.length === 0}>
        {ru ? "Отправить заказ" : "Trimite comanda"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
