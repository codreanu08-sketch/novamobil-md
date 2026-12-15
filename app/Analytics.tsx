"use client";
import { useEffect, useState } from "react";

function localId(storage: Storage, key: string) {
  let value = storage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    storage.setItem(key, value);
  }
  return value;
}

export default function Analytics({
  lang,
  productId,
  enabled = true,
}: {
  lang: string;
  productId: number | null;
  enabled?: boolean;
}) {
  const [consent, setConsent] = useState<boolean | null>(null);
  const ru = lang === "ru";

  useEffect(() => {
    const saved = localStorage.getItem("nova-analytics-consent");
    if (saved === "yes") setConsent(true);
    else if (saved === "no") setConsent(false);
    else setConsent(null);
  }, []);

  useEffect(() => {
    if (!enabled || consent !== true) return;
    const visitorId = localId(localStorage, "nova-analytics-visitor");
    const sessionId = localId(sessionStorage, "nova-analytics-session");
    const record = (type: string, durationSeconds = 0) => {
      void fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          visitorId,
          sessionId,
          type,
          productId: type === "product_view" ? productId : null,
          path: window.location.pathname,
          durationSeconds,
        }),
      }).catch(() => {});
    };

    record(productId === null ? "page_view" : "product_view");
    let lastCounted = Date.now();
    const heartbeat = () => {
      const now = Date.now();
      const seconds = Math.floor((now - lastCounted) / 1000);
      if (document.visibilityState === "visible" && seconds >= 15)
        record("heartbeat", Math.min(seconds, 30));
      lastCounted = now;
    };
    const timer = window.setInterval(heartbeat, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") heartbeat();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", heartbeat);
    return () => {
      heartbeat();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", heartbeat);
    };
  }, [consent, enabled, lang, productId]);

  if (!enabled) return null;
  if (consent !== null)
    return (
      <button
        className="analytics-settings"
        onClick={() => setConsent(null)}
      >
        {ru ? "Настройки статистики" : "Setări statistici"}
      </button>
    );
  return (
    <aside className="analytics-consent" aria-label={ru ? "Настройки аналитики" : "Setări statistici"}>
      <p>
        {ru
          ? "Разрешить анонимную статистику посещений и просмотров товаров? Контактные данные не используются."
          : "Accepți statistici anonime despre vizite și produse vizualizate? Nu folosim datele de contact în statistici."}
      </p>
      <button
        onClick={() => {
          localStorage.setItem("nova-analytics-consent", "no");
          setConsent(false);
        }}
      >
        {ru ? "Нет" : "Refuz"}
      </button>
      <button
        className="green"
        onClick={() => {
          localStorage.setItem("nova-analytics-consent", "yes");
          setConsent(true);
        }}
      >
        {ru ? "Разрешить" : "Accept"}
      </button>
    </aside>
  );
}
