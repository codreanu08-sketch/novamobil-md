"use client";
import { useState } from "react";
type Row = Record<string, any>;
const statuses = ["Nouă", "Confirmată", "Livrată", "Anulată"];
const money = (n: unknown) =>
  n == null || n === "" || !Number.isFinite(Number(n))
    ? "—"
    : Number(n).toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
const clean = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s()+-]/g, "");
function phone(v: string) {
  const digits = String(v || "").replace(/\D/g, "");
  return digits.replace(/^(?:00373|373|0)(?=\d{8}$)/, "");
}
function lines(r: Row): Row[] {
  let items = r.items;
  if (typeof items === "string") {
    try {
      items = JSON.parse(items);
    } catch {
      return [{ title: items }];
    }
  }
  return Array.isArray(items)
    ? items
        .filter(Boolean)
        .map((i) => (typeof i === "object" ? i : { title: String(i) }))
    : [];
}
function details(r: Row) {
  const items = lines(r);
  const time = new Date(r.created_at || "");
  return (
    <div className="nm-lines">
      <strong>
        #{String(r.id).slice(0, 8)} · {r.status || "Nouă"}
      </strong>
      {Number.isFinite(+time) && (
        <small>
          {time.toLocaleString("ro-RO", { timeZone: "Europe/Chisinau" })}
        </small>
      )}
      {items.length ? (
        items.map((i, k) => (
          <div key={k}>
            <b>{String(i.title || i.name || "Produs #" + (i.id ?? "—"))}</b>
            <p>{[i.size, i.color].filter(Boolean).join(" · ")}</p>
            {String(i.quantity ?? i.qty ?? "—")} ×{" "}
            {money(i.unitPrice ?? i.price)}
          </div>
        ))
      ) : (
        <p>Detalii produse indisponibile</p>
      )}
      {Number(r.discount) > 0 && (
        <span>
          Subtotal {money(r.subtotal)} · Reducere {r.coupon_code} −
          {money(r.discount)}
        </span>
      )}
      <strong>Total produse {money(r.total)}</strong>
      {typeof r.notes==="string"&&r.notes.startsWith("[Livrare] ")&&<strong>{/^\[Livrare\] (\d+) MDL/.test(r.notes)?"Total estimat cu servicii "+money(Number(r.total)+Number(r.notes.split(" ")[1])):"Servicii de confirmat"}</strong>}
      {[r.city, r.address, r.email].filter(Boolean).join(" · ")}
      {r.notes && <p style={{whiteSpace:"pre-line"}}>{r.notes}</p>}
    </div>
  );
}
export default function Orders({
  rows,
  clients,
  send,
}: {
  rows: Row[];
  clients: boolean;
  send: (body: Row) => Promise<void>;
}) {
  const [q, search] = useState(""),
    [filter, set] = useState(""),
    [limit, more] = useState(20),
    [busy, wait] = useState(false);
  const groups = new Map<string, Row[]>();
  for (const r of [...rows].sort((a, b) =>
    String(b.created_at || "").localeCompare(String(a.created_at || "")),
  )) {
    const key = (clients && phone(r.phone)) || r.orderSource + ":" + r.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(r);
  }
  const matches = [...groups.entries()].filter(([, group]) =>
    group.some(
      (r) =>
        (!filter || filter === (r.status || "Nouă")) &&
        (!q ||
          [
            r.name,
            r.phone,
            r.id,
            r.city,
            r.email,
            ...lines(r).map((i) => i.title || i.name),
          ].some((v) =>
            clean(String(v ?? "")).includes(clean(q.replace(/^#/, ""))),
          ) ||
          (phone(q).length >= 8 && phone(q) === phone(r.phone))),
    ),
  );
  return (
    <section className="admin-section nm-orders">
      <h2>
        {clients ? "Clienți din comenzi" : "Comenzi"} · {matches.length} din{" "}
        {groups.size}
      </h2>
      <p>
        {clients ? "Istoric grupat după telefon. " : ""}Sunt incluse doar
        comenzile încărcate în panou.
      </p>
      <div className="nm-tools">
        <input
          type="search"
          aria-label="Caută comenzi"
          placeholder="Nume, telefon, oraș, produs sau număr"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            more(20);
          }}
        />
        {!clients && (
          <select
            aria-label="Filtrează după statut"
            value={filter}
            onChange={(e) => {
              set(e.target.value);
              more(20);
            }}
          >
            <option value="">Toate stările</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
      </div>
      {!matches.length && (
        <p>
          {rows.length
            ? "Niciun rezultat pentru filtrele alese."
            : "Nu sunt comenzi încărcate."}
        </p>
      )}
      {matches.slice(0, limit).map(([key, group]) => {
        const r = group[0];
        return (
          <article key={key} className="admin-lead">
            <div>
              <strong>{r.name}</strong>
              <p>
                <a
                  href={"tel:" + String(r.phone || "").replace(/[^+0-9]/g, "")}
                >
                  {r.phone}
                </a>
              </p>
              {clients
                ? group.map((o) => (
                    <details key={o.orderSource + ":" + o.id}>
                      <summary>
                        #{String(o.id).slice(0, 8)} · {o.name} ·{" "}
                        {o.status || "Nouă"} · {money(o.total)}
                      </summary>
                      {details(o)}
                    </details>
                  ))
                : details(r)}
            </div>
            {!clients && (
              <select
                disabled={busy}
                aria-label={"Statut " + r.id}
                value={r.status || "Nouă"}
                onChange={async (e) => {
                  const status = e.target.value;
                  if (
                    !window.confirm(
                      "Schimbi statutul comenzii #" +
                        String(r.id).slice(0, 8) +
                        " în „" +
                        status +
                        "”?",
                    )
                  )
                    return;
                  wait(true);
                  try {
                    await send({
                      id: r.id,
                      orderSource: r.orderSource,
                      status,
                    });
                  } finally {
                    wait(false);
                  }
                }}
              >
                {[...new Set([...statuses, r.status].filter(Boolean))].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            )}
          </article>
        );
      })}
      {matches.length > limit && (
        <button onClick={() => more(limit + 20)}>Arată încă 20</button>
      )}
    </section>
  );
}
