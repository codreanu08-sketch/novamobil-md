"use client";
import { useEffect, useState } from "react";
type Status = {
  telegram: "configured" | "paused" | "missing";
  individual: boolean;
};
export default function Integrations({ token }: { token: string }) {
  const [status, set] = useState<Status | null>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch("/api/manage/integrations", {
      cache: "no-store",
      headers: { Authorization: token },
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const value = await r.json();
        if (active) set(value);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [token]);
  if (!token)
    return <p>Starea integrărilor este disponibilă după autentificare.</p>;
  if (!status)
    return (
      <p role="status">
        {failed
          ? "Starea integrărilor nu este disponibilă."
          : "Verificăm setările…"}
      </p>
    );
  return (
    <section className="pc-block" style={{ paddingBlock: 20 }}>
      <h3>Notificări și acces</h3>
      <p>
        Telegram ·{" "}
        {
          {
            missing: "configurare incompletă",
            paused: "configurat, în pauză până la lansare",
            configured: "configurat pentru comenzi noi",
          }[status.telegram]
        }
      </p>
      <p>
        {status.telegram === "missing"
          ? "Completează TELEGRAM_BOT_TOKEN și TELEGRAM_CHAT_ID în Render, la Environment. Nu introduce tokenul în catalog."
          : "Notificările conțin numărul comenzii, numărul de bucăți și totalul produselor. Verifică primirea în Telegram."}
      </p>
      <p>
        Autentificare activă ·{" "}
        {status.individual ? "cont individual" : "token de administrator"}
      </p>
    </section>
  );
}
