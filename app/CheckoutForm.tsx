"use client";
import Delivery from "./Delivery";
import {estimate,type Destination,type Zone} from "./lib/delivery";
import { useEffect, useState } from "react";

type CartLine = { id: number; size: string; color: string; n: number };

export default function CheckoutForm({
  cart,
  estimatedTotal,
  lang,
  onComplete,zones,destination,change,
}: {
  cart: CartLine[];
  estimatedTotal: number;
  lang: string;
  onComplete: (text:string) => void; zones:Zone[];destination:Destination;change:(d:Destination)=>void;
}) {
  const ru = lang === "ru";
  const [values, setValues] = useState({ name: "", phone: "", email: "", address: "", notes: "" });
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
          ...values,city:destination.city,
          delivery:{floor:destination.floor,lift:destination.lift,assembly:destination.assembly,expected:estimate(zones,destination).total},
          privacyNoticeAck,
          couponCode,
          items: cart.map((line) => ({ id: line.id, size: line.size, color: line.color, quantity: line.n })),
          cartId: localStorage.getItem("nova-cart-id"),
          website: "",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error);
      const final=result.estimatedTotal;
      const amount=final==null?(ru?`Товары: ${result.total} MDL. Стоимость услуг уточняется.`:`Produse: ${result.total} MDL. Costul serviciilor se confirmă telefonic.`):(ru?`Итого с услугами: ${final} MDL.`:`Total estimat cu servicii: ${final} MDL.`);
      try{localStorage.removeItem("nova-cart-id")}catch{}
      onComplete((ru?`Заказ ${result.orderNumber} принят. Подтвердим по телефону. `:`Comanda ${result.orderNumber} a fost înregistrată. O confirmăm telefonic. `)+amount);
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

  return (
    <form className="checkout-form" onSubmit={submit}>
      <h3>{ru ? "Оформление заказа" : "Date pentru comandă"}</h3>
      <p>{ru ? "Подтвердим заказ по телефону. Онлайн-оплата недоступна." : "Confirmăm comanda telefonic. Plata online nu este disponibilă."}</p>
      <p className="checkout-estimate">
        {ru ? "Ориентировочная сумма без промокода:" : "Subtotal estimat, înainte de cupon:"} <strong>{estimatedTotal.toLocaleString("fr-FR")} MDL</strong>
      </p>
      <Delivery zones={zones} value={destination} change={change} total={estimatedTotal} ru={ru} checkout/>
      <h4>{ru ? "Контактные данные" : "Date de contact"}</h4>
      {(["name", "phone", "email", "address", "notes"] as const).map((field) => (
        <label key={field}>
          {({
            name: ru ? "Имя" : "Nume",
            phone: ru ? "Телефон" : "Telefon",
            email: ru ? "Эл. почта (необязательно)" : "Email (opțional)",
            city: ru ? "Город" : "Localitate",
            address: ru ? "Адрес (необязательно)" : "Adresă (opțional)",
            notes: ru ? "Комментарий (необязательно)" : "Notă (opțional)",
          })[field]}
          {field === "notes" ? (
            <textarea
              maxLength={820}
              rows={2}
              value={values[field]}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
            />
          ) : (
            <input name={field}
              type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
              required={["name", "phone", "city"].includes(field)}
              maxLength={field === "address" ? 300 : field === "email" ? 254 : 100}
              autoComplete={field === "name" ? "name" : field === "phone" ? "tel" : field === "email" ? "email" : "street-address"}
              value={values[field]}
              onChange={(event) => setValues({ ...values, [field]: event.target.value })}
              onBlur={() => void saveRecoveryContact()}
            />
          )}
        </label>
      ))}
      <label>
        {ru ? "Промокод (необязательно)" : "Cod promoțional (opțional)"}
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
