"use client";
import { useState } from "react";

export default function ContactForm({
  lang,
  productId,
  quote,
}: {
  lang: string;
  productId: number | null;
  quote?: string;
}) {
  const offer = quote !== undefined;
  const ru = lang === "ru";
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (
      !String(values.get("phone") || "").trim() &&
      !String(values.get("email") || "").trim()
    ) {
      setMessage(
        ru
          ? "Укажите телефон или email."
          : "Completează telefonul sau emailul.",
      );
      return;
    }
    const lines = [
      ru ? "Запрос предложения" : "Solicitare ofertă",
      quote,
      values.get("locality") &&
        (ru ? "Населённый пункт · " : "Localitate · ") + values.get("locality"),
      values.get("budget") &&
        (ru ? "Бюджет · " : "Buget · ") + values.get("budget") + " MDL",
      values.get("message"),
    ].filter(Boolean);
    const content = offer ? lines.join("\n") : String(values.get("message"));
    if (content.length > 3000) {
      setMessage(ru ? "Сократите сообщение." : "Scurtează mesajul.");
      return;
    }
    setSending(true);
    setMessage(ru ? "Отправка…" : "Se trimite…");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          phone: values.get("phone"),
          email: values.get("email"),
          message: content,
          consent: values.get("consent") === "on",
          website: values.get("website"),
          productId,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error);
      form.reset();
      setMessage(
        ru
          ? "Спасибо! Мы скоро свяжемся с вами."
          : "Mulțumim! Revenim în curând.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error && error.message
          ? error.message
          : ru
            ? "Не удалось отправить. Попробуйте позже."
            : "Trimiterea nu a reușit. Încearcă mai târziu.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      {quote && <div className="quote-summary">{quote}</div>}
      {offer && (
        <div className="contact-fields">
          <label>
            {ru ? "Населённый пункт" : "Localitate"}
            <input
              name="locality"
              maxLength={100}
              autoComplete="address-level2"
            />
          </label>
          <label>
            {ru ? "Бюджет, MDL" : "Buget, MDL"}
            <input
              name="budget"
              type="number"
              min="1"
              max="99999999"
              placeholder={ru ? "Необязательно" : "Opțional"}
            />
          </label>
        </div>
      )}
      <label>
        {ru ? "Имя" : "Nume"}
        <input name="name" minLength={2} maxLength={100} required />
      </label>
      <div className="contact-fields">
        <label>
          {ru ? "Телефон" : "Telefon"}
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" />
        </label>
        <label>
          {ru ? "Эл. почта" : "Email"}
          <input
            name="email"
            type="email"
            maxLength={254}
            autoComplete="email"
          />
        </label>
      </div>
      <label>
        {ru ? "Сообщение" : "Mesaj"}
        <textarea
          name="message"
          minLength={quote ? 0 : 5}
          maxLength={offer ? 2100 : 3000}
          required={!quote}
          rows={quote ? 2 : 4}
          placeholder={
            offer
              ? quote
                ? ru
                  ? "Комментарий (необязательно)"
                  : "Detalii suplimentare (opțional)"
                : ru
                  ? "Какая мебель вам нужна?"
                  : "Ce mobilier cauți?"
              : undefined
          }
        />
      </label>
      <label className="contact-consent">
        <input name="consent" type="checkbox" required />
        {ru
          ? "Согласен(на), чтобы NovaMobil использовал мои контактные данные только для ответа на это сообщение."
          : "Sunt de acord ca NovaMobil să folosească datele mele de contact doar pentru a răspunde la acest mesaj."}
      </label>
      <label className="contact-honeypot" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="green" disabled={sending}>
        {offer
          ? ru
            ? "Отправить заявку"
            : "Trimite cererea"
          : ru
            ? "Отправить сообщение"
            : "Trimite mesajul"}
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
