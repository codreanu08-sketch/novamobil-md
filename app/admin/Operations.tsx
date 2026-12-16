"use client";
import { useEffect, useState } from "react";
import {
  blank,
  payload,
  totals,
  states,
  today,
  type Order,
  type Details,
  type Receipt,
  type RecordData,
} from "../lib/operations";
type Supplier = { id: string; name: string };
type Cost = {
  product_id: number;
  supplier_id: string;
  purchase_bani: number;
  product_title: string;
};
type Data = { records: RecordData[]; suppliers: Supplier[]; costs: Cost[] };
const url = "/api/manage/operations";
const key = (o: Order) => o.orderSource + ":" + o.id;
const money = (n: number | null) =>
  n === null
    ? "De completat"
    : (n / 100).toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
const cents = (s: string) => Math.round(Number(s) * 100);
const views = ["Finanțe", "Achiziții", "Calendar", "Avansuri și solduri"];
function items(o: Order): any[] {
  try {
    const a = typeof o.items === "string" ? JSON.parse(o.items) : o.items;
    return Array.isArray(a) ? a.filter(Boolean) : [];
  } catch {
    return [];
  }
}
const label = (x: any) =>
  [
    x.title || x.name || "Produs #" + (x.id ?? x.productId ?? "—"),
    x.size,
    x.color,
  ]
    .filter(Boolean)
    .join(" · ");
const sample: Order = {
  id: "00000000-0000-4000-8000-000000000001",
  orderSource: "nova_orders",
  name: "Exemplu demonstrativ",
  phone: "",
  city: "Orhei",
  created_at: new Date().toISOString(),
  status: "Livrată",
  total: 8490,
  items: [{ id: 1, title: "Pat Luna", quantity: 1 }],
};
const demoId = "00000000-0000-4000-8000-000000000002";
function Metrics({ rows }: { rows: [string, number | null][] }) {
  return (
    <div className="pc-metrics">
      {rows.map(([title, v]) => (
        <div key={title}>
          <small>{title}</small>
          <strong>{money(v)}</strong>
        </div>
      ))}
    </div>
  );
}
export default function Operations({
  token,
  orders,
}: {
  token: string;
  orders: Order[];
}) {
  const [data, put] = useState<Data | null>(
    token
      ? null
      : {
          records: [],
          suppliers: [{ id: demoId, name: "Furnizor demo" }],
          costs: [
            {
              supplier_id: demoId,
              product_id: 1,
              purchase_bani: 550000,
              product_title: "Pat Luna",
            },
          ],
        },
  );
  const [selected, pick] = useState(""),
    [view, tab] = useState(0),
    [msg, say] = useState(""),
    [q, find] = useState(""),
    [month, period] = useState(""),
    [day, date] = useState(""),
    [outstanding, only] = useState(false);
  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch(url, { headers: { Authorization: token }, cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const v = await r.json();
        if (active) put(v);
      })
      .catch(() => {
        if (active) say("Nu am putut încărca datele. Redeschide secțiunea.");
      });
    return () => {
      active = false;
    };
  }, [token]);
  if (!data) return <p>{msg || "Se încarcă…"}</p>;
  const records = new Map(
    data.records.map((r) => [r.source + ":" + r.order_id, r]),
  );
  const supplier = (id: string) =>
    data.suppliers.find((s) => s.id === id)?.name || "—";
  const all = (token ? orders : [sample]).map((o) => {
    const r = records.get(key(o)),
      d = r?.details || blank;
    return { o, d, r, ...totals(o, d, r?.receipts || []) };
  });
  const current = all.find((x) => key(x.o) === selected);
  const visible = all.filter(({ o, d, balance }) => {
    if (view === 2 && (!d.day || (day && !d.day.startsWith(day)))) return false;
    if (view === 3 && outstanding && (balance === 0 || balance === null))
      return false;
    if (
      view === 0 &&
      month &&
      new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Chisinau" })
        .format(new Date(o.created_at))
        .slice(0, 7) !== month
    )
      return false;
    return [
      o.id,
      o.name,
      o.phone,
      o.city,
      d.team,
      ...d.purchases.map((x) => supplier(x.supplier) + " " + x.item),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase());
  });
  if (view === 2)
    visible.sort((a, b) =>
      (a.d.day + a.d.start).localeCompare(b.d.day + b.d.start),
    );
  const delivered = visible.filter((x) => x.o.status === "Livrată"),
    known = delivered.filter((x) => x.profit !== null);
  const metrics: [string, number | null][] = [
    [
      "Livrate cu total cunoscut",
      delivered.reduce((s, x) => s + (x.total ?? 0), 0),
    ],
    ["Costuri · fișe complete", known.reduce((s, x) => s + x.cost, 0)],
    [
      "Profit estimat · fișe complete",
      known.length ? known.reduce((s, x) => s + x.profit!, 0) : null,
    ],
    ["Încasări nete · toate stările", visible.reduce((s, x) => s + x.paid, 0)],
    [
      "De încasat",
      visible.reduce((s, x) => s + Math.max(0, x.balance ?? 0), 0),
    ],
    [
      "De restituit",
      visible.reduce((s, x) => s + Math.max(0, -(x.balance ?? 0)), 0),
    ],
  ];
  return (
    <section className="admin-section procurement ops">
      <h2>Operațiuni</h2>
      {!token && (
        <p className="pc-note">
          Simulare locală. Datele demonstrative dispar la ieșirea din modul.
        </p>
      )}
      {current ? (
        <Editor
          key={selected}
          {...current}
          data={data}
          token={token}
          back={() => pick("")}
          saved={(record) => {
            put({
              ...data,
              records: [
                record,
                ...data.records.filter(
                  (r) => r.source + ":" + r.order_id !== selected,
                ),
              ],
            });
            say("Fișă salvată.");
            pick("");
          }}
        />
      ) : (
        <>
          <div className="pc-row">
            {views.map((x, i) => (
              <button
                key={x}
                aria-pressed={view === i}
                className={view === i ? "green" : ""}
                onClick={() => {
                  tab(i);
                  find("");
                  say("");
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <p role="status">{msg}</p>
          <div className="pc-row">
            <label>
              Caută după client, produs, furnizor sau echipă
              <input value={q} onChange={(e) => find(e.target.value)} />
            </label>
            {view === 0 && (
              <label>
                Luna creării comenzii
                <input
                  type="month"
                  value={month}
                  onChange={(e) => period(e.target.value)}
                />
              </label>
            )}
            {view === 2 && (
              <>
                <label>
                  Data programării
                  <input
                    type="date"
                    value={day}
                    onChange={(e) => date(e.target.value)}
                  />
                </label>
                <button onClick={() => date(today())}>Azi</button>
                <button onClick={() => date("")}>Toate datele</button>
              </>
            )}
            {view === 3 && (
              <button onClick={() => only(!outstanding)}>
                {outstanding ? "Toate comenzile" : "Doar solduri deschise"}
              </button>
            )}
          </div>
          <p>
            {visible.length} rezultate din {all.length} comenzi încărcate ·
            maximum 500 de comenzi recente.
          </p>
          {(view === 0 || view === 3) && (
            <>
              <Metrics rows={view === 0 ? metrics : metrics.slice(3)} />
              <p>
                {visible.filter((x) => x.total === null).length} fără total.
                Profitul include {known.length} din {delivered.length} livrări,
                cu costuri marcate complete. Estimare înainte de impozite și
                cheltuieli generale. Filtrele se aplică tuturor sumelor.
              </p>
            </>
          )}
          {view === 1 && (
            <p>
              Urmărește comenzile interne către furnizori. Plasarea efectivă se
              face separat.
            </p>
          )}
          {view === 2 && (
            <p>
              Agenda echipelor · ora Moldovei. Pentru o programare nouă,
              deschide o comandă din Finanțe.
            </p>
          )}
          {visible.map(({ o, d, balance, total, paid }) => (
            <article key={key(o)} className="pc-block">
              {view === 2 && (
                <strong>
                  {d.day} · {d.start}–{d.end} · {d.team} · {d.job}
                </strong>
              )}
              <strong>
                #{o.id.slice(0, 8)} · {o.name} · {o.status}
              </strong>
              <p>{[o.city, o.address, o.phone].filter(Boolean).join(" · ")}</p>
              {view === 1 ? (
                d.purchases.length ? (
                  d.purchases.map((p, i) => (
                    <p key={i}>
                      {supplier(p.supplier)} · {p.qty} × {p.item} ·{" "}
                      {money(p.unit * p.qty)} · {p.state} {p.due}
                    </p>
                  ))
                ) : (
                  <p>Fără achiziții înregistrate</p>
                )
              ) : (
                <p>
                  Total {money(total)} · Încasat {money(paid)} ·{" "}
                  {balance !== null && balance < 0
                    ? "De restituit " + money(-balance)
                    : "Sold " + money(balance)}
                </p>
              )}
              <button
                onClick={() => {
                  pick(key(o));
                  say("");
                }}
              >
                Deschide fișa
              </button>
            </article>
          ))}
          {!visible.length && <p>Nicio comandă pentru această selecție.</p>}
        </>
      )}
    </section>
  );
}
function Editor({
  o,
  d,
  r,
  back,
  saved,
  token,
  data,
}: {
  o: Order;
  d: Details;
  r?: RecordData;
  back: () => void;
  saved: (r: RecordData) => void;
  token: string;
  data: Data;
}) {
  const [form, set] = useState(d),
    [busy, wait] = useState(false),
    [error, say] = useState("");
  const patch = (x: Partial<Details>) => set({ ...form, ...x });
  const receipts = r?.receipts || [];
  const { total, paid, balance, cost, profit } = totals(o, form, receipts);
  type Purchase = Details["purchases"][number];
  function change(i: number, x: Partial<Purchase>) {
    patch({
      purchases: form.purchases.map((p, j) => (i === j ? { ...p, ...x } : p)),
      complete: false,
    });
  }
  function add(x?: any) {
    const c =
      x &&
      data.costs.find(
        (c) => c.product_id === x.id && c.product_title === x.title,
      );
    patch({
      purchases: [
        ...form.purchases,
        {
          productId: Number.isSafeInteger(x?.id) ? x.id : undefined,
          supplier: c?.supplier_id || "",
          item: x ? label(x).slice(0, 300) : "",
          qty: Number(x?.quantity || x?.qty || 1),
          unit: c?.purchase_bani || 0,
          state: "Schiță",
          due: "",
        },
      ],
      complete: false,
    });
  }
  async function save(f: FormData) {
    say("");
    const payment = f.get("amount")
      ? {
          amount: cents(String(f.get("amount"))),
          date: f.get("date"),
          kind: f.get("kind"),
          method: f.get("method"),
          ref: f.get("ref"),
        }
      : undefined;
    const parsed = payload.safeParse({
      source: o.orderSource,
      order_id: o.id,
      version: r?.version || 0,
      details: form,
      payment,
    });
    if (!parsed.success) {
      say(
        "Completează furnizorul, costul și produsul. Pentru programări alege echipa și un interval valid.",
      );
      return;
    }
    const body = parsed.data,
      p = body.payment;
    if (
      p &&
      (p.date > today() ||
        (p.kind === "Restituire"
          ? p.amount > paid
          : balance === null || p.amount > balance))
    ) {
      say("Data sau suma plății este incorectă. Verifică soldul.");
      return;
    }
    wait(true);
    try {
      if (!token) {
        saved({
          ...body,
          version: body.version + 1,
          receipts: p ? [...receipts, p] : receipts,
        });
        return;
      }
      const response = await fetch(url, {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      saved(result);
    } catch (e) {
      say((e as Error).message || "Eroare la salvare.");
    } finally {
      wait(false);
    }
  }
  function amount(
    k: "legacy" | "fee" | "transport" | "assembly" | "other",
    name: string,
  ) {
    return (
      <label>
        {name}
        <input
          type="number"
          min="0"
          max="99999999.99"
          step=".01"
          required={k !== "legacy"}
          defaultValue={form[k] === null ? "" : form[k]! / 100}
          onChange={(e) =>
            patch({
              [k]:
                k === "legacy" && !e.target.value
                  ? null
                  : cents(e.target.value),
            })
          }
        />
      </label>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(new FormData(e.currentTarget));
      }}
    >
      <fieldset disabled={busy} style={{ width: "100%" }}>
        <div className="pc-block">
          <button type="button" onClick={back}>
            Înapoi fără salvare
          </button>
          <h3>
            {o.name} · {o.status}
          </h3>
          <p>
            {[o.phone, o.city, o.address, o.notes].filter(Boolean).join(" · ")}
          </p>
          <div className="pc-row">
            {o.total == null && amount("legacy", "Total produse, MDL")}
            {amount("fee", "Servicii facturate clientului, MDL")}
          </div>
          <Metrics
            rows={[
              ["Total client", total],
              ["Încasat net", paid],
              [
                balance !== null && balance < 0 ? "De restituit" : "De încasat",
                balance === null ? null : Math.abs(balance),
              ],
            ]}
          />
        </div>
        <div className="pc-block">
          <h3>Comenzi către furnizori</h3>
          <p>
            Rândurile sunt interne. Nu se transmit furnizorului. Verifică
            prețurile preluate din catalog.
          </p>
          {items(o).map((x, i) => (
            <div key={i} className="pc-row">
              <p>
                {x.quantity || x.qty || 1} × {label(x)}
              </p>
              <button type="button" onClick={() => add(x)}>
                Preia produsul
              </button>
            </div>
          ))}
          {!data.suppliers.length && (
            <p>Adaugă mai întâi un furnizor în Furnizori și marje.</p>
          )}
          {form.purchases.map((p, i) => (
            <div className="pc-row pc-note" key={i}>
              <label>
                Furnizor
                <select
                  required
                  value={p.supplier}
                  onChange={(e) =>
                    change(i, { supplier: e.target.value, unit: 0 })
                  }
                >
                  <option value="">Selectează</option>
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Produs și variantă
                <input
                  required
                  maxLength={300}
                  value={p.item}
                  onChange={(e) => change(i, { item: e.target.value })}
                />
              </label>
              <label>
                Bucăți
                <input
                  required
                  type="number"
                  min={1}
                  max={9999}
                  value={p.qty || ""}
                  onChange={(e) => change(i, { qty: Number(e.target.value) })}
                />
              </label>
              <label>
                Cost unitar, MDL
                <input
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  key={p.supplier + p.item + ":" + i}
                  defaultValue={p.unit / 100}
                  onChange={(e) => change(i, { unit: cents(e.target.value) })}
                />
              </label>
              <label>
                Stare
                <select
                  value={p.state}
                  onChange={(e) =>
                    change(i, {
                      state: e.target.value as Purchase["state"],
                      received:
                        e.target.value === "Recepționată"
                          ? p.received || today()
                          : "",
                    })
                  }
                >
                  {states.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Termen
                <input
                  type="date"
                  value={p.due}
                  onChange={(e) => change(i, { due: e.target.value })}
                />
              </label>
              {p.state === "Recepționată" && (
                <label>
                  Recepționată la
                  <input
                    type="date"
                    max={today()}
                    value={p.received || ""}
                    onChange={(e) => change(i, { received: e.target.value })}
                  />
                </label>
              )}
              <label>
                Asociere în raport
                <select
                  value={p.productId ?? ""}
                  onChange={(e) =>
                    change(i, {
                      productId:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    })
                  }
                >
                  <option value="">Neasociat</option>
                  {items(o)
                    .filter((x) => Number.isSafeInteger(x.id))
                    .map((x, n) => (
                      <option key={n} value={x.id}>
                        #{x.id} · {label(x)}
                      </option>
                    ))}
                </select>
              </label>
              <b>{money(p.qty * p.unit)}</b>
              <button
                type="button"
                onClick={() =>
                  patch({
                    purchases: form.purchases.filter((_, j) => i !== j),
                    complete: false,
                  })
                }
              >
                Elimină
              </button>
            </div>
          ))}
          <button type="button" onClick={() => add()}>
            Adaugă achiziție
          </button>
          <div className="pc-row">
            {amount("transport", "Cost transport")}
            {amount("assembly", "Cost montaj")}
            {amount("other", "Alte costuri")}
          </div>
          <label>
            Costuri verificate
            <select
              value={form.complete ? "1" : "0"}
              onChange={(e) => patch({ complete: e.target.value === "1" })}
            >
              <option value="0">Incomplete</option>
              <option value="1">Complete</option>
            </select>
          </label>
          <Metrics
            rows={[
              ["Cheltuieli", cost],
              ["Profit estimat", profit],
            ]}
          />
        </div>
        <div className="pc-block">
          <h3>Programare · ora Moldovei</h3>
          <div className="pc-row">
            <label>
              Data programării
              <input
                type="date"
                value={form.day}
                onChange={(e) => patch({ day: e.target.value })}
              />
            </label>
            <label>
              Început
              <input
                type="time"
                required
                value={form.start}
                onChange={(e) => patch({ start: e.target.value })}
              />
            </label>
            <label>
              Sfârșit
              <input
                type="time"
                required
                value={form.end}
                onChange={(e) => patch({ end: e.target.value })}
              />
            </label>
            <label>
              Echipă
              <input
                maxLength={100}
                required={!!form.day}
                value={form.team}
                onChange={(e) => patch({ team: e.target.value })}
              />
            </label>
            <label>
              Serviciu
              <select
                value={form.job}
                onChange={(e) =>
                  patch({ job: e.target.value as Details["job"] })
                }
              >
                {["Livrare", "Montaj", "Livrare și montaj"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() =>
                patch({ day: "", team: "", start: "09:00", end: "11:00" })
              }
            >
              Șterge programarea
            </button>
          </div>
          <label>
            Note interne
            <textarea
              maxLength={1000}
              value={form.notes}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
        </div>
        <div className="pc-block">
          <h3>Plăți și restituiri</h3>
          {receipts.map((p, i) => (
            <p key={i}>
              {p.date} · {p.kind} · {money(p.amount)} · {p.method} {p.ref}
            </p>
          ))}
          <p>
            Înregistrează doar sume deja plătite. Lasă suma goală dacă nu adaugi
            o plată. Nu se transferă bani.
          </p>
          <div className="pc-row">
            <label>
              Tip
              <select name="kind">
                <option>Avans</option>
                <option>Încasare</option>
                <option>Restituire</option>
              </select>
            </label>
            <label>
              Suma, MDL
              <input type="number" min=".01" step=".01" name="amount" />
            </label>
            <label>
              Metodă
              <select name="method">
                <option>Numerar</option>
                <option>Card</option>
                <option>Transfer</option>
              </select>
            </label>
            <label>
              Data plății
              <input
                type="date"
                name="date"
                defaultValue={today()}
                max={today()}
              />
            </label>
            <label>
              Referință document
              <input name="ref" maxLength={100} />
            </label>
          </div>
        </div>
        <p role="status">{error}</p>
        <button className="green" disabled={busy}>
          Salvează operațiunile
        </button>
      </fieldset>
    </form>
  );
}
