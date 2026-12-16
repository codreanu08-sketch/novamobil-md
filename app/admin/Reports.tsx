"use client";
import {Target,Compare} from "./Scenarios";
import { useState, useEffect } from "react";
import type { Catalog } from "../data";
import { today, blank } from "../lib/operations";
import { report, type History, type Goal, type Offer } from "../lib/reports";
type Data = ReturnType<typeof report> & {
  goals: Goal[];
  suppliersList: { id: string; name: string }[];
  costs: Offer[];
};
const money = (x: number) =>
  (x / 100).toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
const when = (s: string) =>
  new Date(s).toLocaleString("ro-RO", { timeZone: "Europe/Chisinau" });
const url = "/api/manage/reports";
const metrics = {
  sales: "Vânzări",
  cost: "Cheltuieli",
  profit: "Profit estimat",
};
const pages = ["Rezultate", "Marje", "Produse", "Furnizori", "Istoric prețuri"];
function simulation(month: string): Data {
  const o = {
    id: "1",
    status: "Livrată",
    orderSource: "nova_orders" as const,
    total: 8490,
    created_at: month + "-10T12:00:00Z",
    items: [{ id: 1, title: "Pat Luna", quantity: 1, unitPrice: 8490 }],
  };
  return {
    ...report(
      [o],
      [
        {
          source: o.orderSource,
          order_id: o.id,
          version: 1,
          receipts: [],
          details: {
            ...blank,
            complete: true,
            transport: 40000,
            purchases: [
              {
                item: "Pat Luna",
                qty: 1,
                supplier: "demo",
                unit: 550000,
                due: month + "-10",
                received: month + "-09",
                state: "Recepționată",
              },
            ],
          },
        },
      ],
      month,
    ),
    goals: [],
    suppliersList: [{ id: "demo", name: "Furnizor demo" }],
    costs: [
      {
        supplier_id: "demo",
        product_id: 1,
        product_title: "Pat Luna|Кровать Luna",
        purchase_bani: 550000,
        extra_bani: 40000,
      },
    ],
  };
}
export default function Reports({
  token,
  content,
}: {
  token: string;
  content: Catalog;
}) {
  const [month, select] = useState(today().slice(0, 7)),
    [data, set] = useState<Data | null>(null),
    [msg, say] = useState(""),
    [page, go] = useState(0),
    [metric, show] = useState<keyof typeof metrics>("sales"),
    [focus, hover] = useState(11),
    [saved, remember] = useState<Goal[]>([]),
    [busy, wait] = useState(false);
  const [offset, move] = useState(0),
    [id, filter] = useState(""),
    [history, list] = useState<History[] | null>(null);
  useEffect(() => {
    let live = true;
    say("");
    set(null);
    hover(11);
    if (!token) {
      set({ ...simulation(month), goals: saved });
      return;
    }
    fetch(url + "?month=" + month, {
      headers: { Authorization: token },
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const result = await r.json();
        if (live) set(result);
      })
      .catch(() => {
        if (live) say("Raport indisponibil. Reîncarcă secțiunea.");
      });
    return () => {
      live = false;
    };
  }, [month, token, saved]);
  useEffect(() => {
    if (page !== 4) return;
    let live = true;
    list(null);
    say("");
    if (!token) {
      list([]);
      return;
    }
    fetch(
      url + "?history=1&product=" + encodeURIComponent(id) + "&page=" + offset,
      { headers: { Authorization: token }, cache: "no-store" },
    )
      .then(async (r) => {
        if (!r.ok) throw Error();
        const v = await r.json();
        if (live) list(v);
      })
      .catch(() => {
        if (live) say("Nu am putut încărca istoricul.");
      });
    return () => {
      live = false;
    };
  }, [token, page, id, offset]);
  if (!data) return <p>{msg || "Se calculează…"}</p>;
  const goal = data.goals.find((g) => g.month === month) ?? {
    month,
    sales: 0,
    margin: 1500,
  };
  const names = new Map(data.suppliersList.map((x) => [x.id, x.name]));
  const monthData = data.trend[11],
    selected = data.trend[focus];
  const max = Math.max(1, ...data.trend.map((x) => Math.abs(x[metric])));
  const products = new Map(content.products.map((x) => [x.id, x]));
  const discounts = new Map(
    content.discounts.map((x) => [x.product, x.percent]),
  );
  const offers = data.costs
    .flatMap((c) => {
      const p = products.get(c.product_id);
      if (!p || p.title !== c.product_title) return [];
      const cost = c.purchase_bani + c.extra_bani,
        price =
          Math.round((p.price * (100 - (discounts.get(p.id) || 0))) / 100) *
          100;
      return [
        {
          ...c,
          price,
          cost,
          margin: price ? (100 * (price - cost)) / price : -Infinity,
        },
      ];
    })
    .sort((a, b) => a.margin - b.margin);
  const below = offers.filter((x) => (x.price - x.cost) * 10000 < goal.margin * x.price);
  const missing =
    content.products.length - new Set(offers.map((x) => x.product_id)).size;
  async function save(form: FormData) {
    const next = {
      month,
      sales: Math.round(Number(form.get("sales")) * 100),
      margin: Math.round(Number(form.get("margin")) * 100),
    };
    wait(true);
    say("");
    try {
      if (token) {
        const r = await fetch(url, {
          method: "POST",
          headers: { Authorization: token, "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        if (!r.ok) throw Error();
      }
      const goals = [...data!.goals.filter((g) => g.month !== month), next];
      if (!token) remember(goals);
      set({ ...data!, goals });
      say("Obiectiv salvat.");
    } catch {
      say("Nu s-a salvat obiectivul.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="admin-section procurement ops nm-reports">
      <h2>Rapoarte și obiective</h2>
      {!token && (
        <p className="pc-note">
          Simulare locală cu date fictive pentru luna selectată. Modificările
          dispar la ieșire.
        </p>
      )}
      <div className="pc-row">
        {pages.map((v, i) => (
          <button
            key={v}
            aria-pressed={page === i}
            onClick={() => {
              go(i);
              say("");
            }}
          >
            {v}
            {i === 1 ? " · " + below.length : ""}
          </button>
        ))}
      </div>
      {page !== 4 && (
        <div className="pc-row">
          <label>
            Luna de referință
            <input
              type="month"
              min="2000-01"
              max="2099-12"
              disabled={busy}
              value={month}
              onChange={(e) => {
                if (/^20\d\d-\d\d$/.test(e.target.value))
                  select(e.target.value);
              }}
            />
          </label>
          <button disabled={busy} onClick={() => select(today().slice(0, 7))}>
            Luna curentă
          </button>
        </div>
      )}
      <p role="status">{msg}</p>
      {page !== 4 && page !== 1 && (
        <p>
          Comenzi grupate după luna creării, ora Moldovei. Stările reflectă
          situația actuală.
        </p>
      )}
      {page === 0 && (
        <>
          <div className="pc-metrics">
            {[
              ["Vânzări livrate", money(monthData.sales)],
              ["Cheltuieli", monthData.complete ? money(monthData.cost) : "—"],
              [
                "Profit estimat",
                monthData.complete ? money(monthData.profit) : "—",
              ],
              ["Sub marja țintă", below.length + " oferte"],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <p>
            {monthData.count} livrări · {monthData.unknown} fără total.
            Costurile și profitul includ doar cele {monthData.complete} fișe
            complete, înainte de taxe și cheltuieli generale.
          </p>
          <div className="pc-block">
            <h3>Obiectiv lunar</h3>
            <form
              key={month}
              onSubmit={(e) => {
                e.preventDefault();
                void save(new FormData(e.currentTarget));
              }}
            >
              <label>
                Vânzări țintă, MDL
                <input
                  required
                  type="number"
                  name="sales"
                  min={0}
                  max={99999999}
                  step=".01"
                  defaultValue={goal.sales / 100}
                />
              </label>
              <label>
                Marjă minimă, %
                <input
                  type="number"
                  required
                  name="margin"
                  min="0"
                  max="99.99"
                  step=".01"
                  defaultValue={goal.margin / 100}
                />
              </label>
              <button className="green" disabled={busy}>
                Salvează obiectivul
              </button>
            </form>
            {goal.sales > 0 ? (
              <>
                <progress
                  style={{ width: "100%", accentColor: "#007a53" }}
                  value={monthData.sales}
                  max={goal.sales}
                />
                <strong>
                  {((100 * monthData.sales) / goal.sales).toFixed(1)}% ·{" "}
                  {monthData.sales >= goal.sales ? "Depășire " : "Rămân "}
                  {money(Math.abs(goal.sales - monthData.sales))}
                </strong>
              </>
            ) : (
              <p>Fără obiectiv de vânzări stabilit.</p>
            )}
          </div>
          <Target sales={monthData.sales} count={monthData.count} unknown={monthData.unknown} target={goal.sales}/>
          <div className="pc-block">
            <h3>Ultimele 12 luni</h3>
            <div className="pc-row">
              {(Object.keys(metrics) as (keyof typeof metrics)[]).map((k) => (
                <button
                  key={k}
                  aria-pressed={metric === k}
                  onClick={() => show(k)}
                >
                  {metrics[k]}
                </button>
              ))}
            </div>
            <strong aria-live="polite">
              {selected.month} · {metrics[metric]} ·{" "}
              {metric !== "sales" && !selected.complete
                ? "Fără costuri complete"
                : money(selected[metric])}
            </strong>
            <div className="nm-bars">
              {data.trend.map((x, i) => {
                const n = x[metric],
                  negative = data.trend.some((y) => y[metric] < 0),
                  height = (Math.abs(n) / max) * (negative ? 48 : 96);
                return (
                  <button
                    key={x.month}
                    title={x.month + " · " + money(n)}
                    aria-label={x.month + " " + money(n)}
                    aria-pressed={focus === i}
                    onMouseEnter={() => hover(i)}
                    onFocus={() => hover(i)}
                    onClick={() => hover(i)}
                  >
                    <span>
                      <i
                        style={{
                          bottom:
                            (negative ? 50 : 0) - (n < 0 ? height : 0) + "%",
                          height: height + "%",
                          background:
                            n < 0
                              ? "#af392c"
                              : focus === i
                                ? "#007a53"
                                : "#102e50",
                        }}
                      />
                    </span>
                    {x.month.slice(5)}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => select(selected.month)}
              disabled={busy || focus === 11}
            >
              Vezi luna {selected.month}
            </button>
          </div>
        </>
      )}
      {page === 1 && (
        <div className="pc-block">
          <Compare offers={offers} names={names} margin={goal.margin}/>
          <h3>Oferte sub {goal.margin / 100}%</h3>
          <p>
            Pragul lunii selectate se aplică prețurilor curente din catalogul
            deschis, după reducerile pe produs. Comparăm fiecare furnizor
            separat, inclusiv costurile suplimentare. {missing} produse fără
            cost asociat.
          </p>
          {!below.length && <p>Nicio ofertă evaluată sub prag.</p>}
          {below.map((x) => (
            <article key={x.product_id + x.supplier_id}>
              <b>
                #{x.product_id} {x.product_title.split("|")[0]} ·{" "}
                {names.get(x.supplier_id)}
              </b>
              <p>
                Cost {money(x.cost)} · vânzare {money(x.price)} ·{" "}
                {Number.isFinite(x.margin)
                  ? x.margin.toFixed(2) + "%"
                  : "Preț zero"}
              </p>
            </article>
          ))}
        </div>
      )}
      {page === 2 && (
        <div className="pc-block">
          <h3>Clasament după profit estimat</h3>
          <p>
            Din cele {monthData.complete} livrări cu costuri complete,{" "}
            {data.skipped} au fost excluse din cauza asocierilor sau
            cantităților neclare. Reducerile pe comandă, serviciile și costurile
            comune se distribuie proporțional cu valoarea produselor.
          </p>
          {data.products.map((x, i) => (
            <article key={x.id}>
              <b>
                {i + 1}. {x.title} · {money(x.profit)}
              </b>
              <p>
                #{x.id} · {x.units} buc.
              </p>
            </article>
          ))}
          {!data.products.length && <p>Nu sunt livrări eligibile.</p>}
        </div>
      )}
      {page === 3 && (
        <div className="pc-block">
          <h3>Furnizori după valoarea achizițiilor</h3>
          <p>
            Numărăm pozițiile de achiziție, fără schițe. Punctualitatea se
            calculează numai pentru recepțiile cu ambele date completate.
          </p>
          {data.suppliers.map((x) => (
            <article key={x.id}>
              <b>
                {names.get(x.id) || "Furnizor necunoscut"} · {money(x.amount)}
              </b>
              <p>
                {x.received} din {x.lines} recepționate · {x.late} restante ·{" "}
                {x.canceled} anulate
              </p>
              <p>
                La timp{" "}
                {x.checked
                  ? x.onTime +
                    " / " +
                    x.checked +
                    " (" +
                    Math.round((x.onTime * 100) / x.checked) +
                    "%)"
                  : "—"}
              </p>
            </article>
          ))}
          {!data.suppliers.length && (
            <p>Nu sunt achiziții pentru această lună.</p>
          )}
        </div>
      )}
      {page === 4 && (
        <div className="pc-block">
          <h3>Modificări salvate · toate lunile</h3>
          <label>
            ID produs
            <input
              inputMode="numeric"
              value={id}
              onChange={(e) => {
                move(0);
                filter(e.target.value.replace(/\D/g, "").slice(0, 15));
              }}
            />
          </label>
          {history?.slice(0, 40).map((x) => (
            <article key={x.id}>
              <b>
                #{x.product_id} {x.title.split("|")[0]} · {x.kind}
              </b>
              <p>
                {when(x.at_time)} {x.supplier ? names.get(x.supplier) : ""}
              </p>
              <strong>
                {x.previous === null ? "—" : money(x.previous)} →{" "}
                {x.amount === null ? "—" : money(x.amount)}
              </strong>
            </article>
          ))}
          {history?.length === 0 && (
            <p>Nicio schimbare înregistrată de la activarea istoricului.</p>
          )}
          <div className="pc-row">
            <button disabled={!offset} onClick={() => move(offset - 1)}>
              Înapoi
            </button>
            <button
              disabled={!history || history.length <= 40}
              onClick={() => move(offset + 1)}
            >
              Înainte
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
