"use client";
import { useState, useEffect } from "react";
import {listPrice} from "./pricing";
import { sheet } from "./sheet";
import Contracts from "./Contracts";
import Papa from "papaparse";
import type { Catalog } from "../data";

type Supplier = {
  id: string;
  name: string;
  contact: string;
  representative: string;
  contract_ref: string;
  terms: string;
  lead_days: number | null;
};
type Cost = {
  product_id: number;
  product_title: string;
  purchase_bani: number;
  extra_bani: number;
  transport_bani: number;
  assembly_bani: number;
  ads_bani: number;
};
type Price = Cost & { supplier_id: string };
type Snapshot = { suppliers: Supplier[]; costs: Price[] };
const url = "/api/manage/procurement";
const ron = (v: number) =>
  (v / 100).toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
function cents(s: string) {
  const value = s.trim().replace(",", ".");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(value)) return NaN;
  return Math.round(Number(value) * 100);
}
export default function Procurement({
  content,
  draft,
  token,
}: {
  content: Catalog;
  draft: (products: Catalog["products"]) => void;
  token: string;
}) {
  const [data, setData] = useState<Snapshot>({ suppliers: [], costs: [] });
  const [selected, choose] = useState(""),
    [edit, setEdit] = useState(false),
    [busy, setBusy] = useState(!!token),
    [msg, status] = useState("");
  const [pid, pick] = useState(content.products[0]?.id);
  const [search, filter] = useState(""),
    [price, input] = useState(""),
    [extra, expenses] = useState("0");
  const [stocks, setStocks] = useState(new Map<number, number>()),
    [pricing, auto] = useState(false);
  const [batch, preview] = useState<Cost[]>([]),
    [errors, issues] = useState<string[]>([]);
  const [page, move] = useState(0);
  const supplier = data.suppliers.find((x) => x.id === selected);
  const products = new Map(content.products.map((p) => [p.id, p]));
  const current = products.get(pid);
  const discounts = new Map(
    content.discounts.map((d) => [d.product, d.percent]),
  );
  const sale = (id: number) =>
    Math.round(
      ((products.get(id)?.price || 0) * (100 - (discounts.get(id) || 0))) / 100,
    ) * 100;
  const costs = data.costs.filter((x) => x.supplier_id === selected);
  const saved = new Map(costs.map((x) => [x.product_id, x]));
  const filtered = content.products.filter((p) =>
    (p.id + " " + p.title).toLowerCase().includes(search.trim().toLowerCase()),
  );
  const [transport, setTransport] = useState("0"),
    [assembly, setAssembly] = useState("0"),
    [ads, setAds] = useState("0"),
    [goal, setGoal] = useState("15");
  const extras = cents(extra) + cents(transport) + cents(assembly) + cents(ads);
  const total = cents(price) + extras;
  const target = cents(goal);
  const minimum =
    target < 10000 ? Math.ceil((total * 10000) / (10000 - target)) : NaN;
  const limit = sale(pid) - minimum;
  const valid =
    Number.isFinite(total) && extras <= 9999999999 && cents(price) > 0;
  const margin = (v: number, c: number) =>
    v ? (((v - c) * 100) / v).toFixed(1) + "%" : "—";
  async function api(body?: object) {
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: token, "Content-Type": "application/json" },
      cache: "no-store",
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "Cererea a eșuat.");
    return result;
  }
  function selectProduct(
    id: number,
    rows: Price[] = data.costs,
    sid = selected,
  ) {
    pick(id);
    const c = rows.find(
      (x) =>
        x.product_id === id &&
        x.supplier_id === sid &&
        x.product_title === products.get(id)?.title,
    );
    input(c ? String(c.purchase_bani / 100) : "");
    setTransport(String((c?.transport_bani || 0) / 100));
    setAssembly(String((c?.assembly_bani || 0) / 100));
    setAds(String((c?.ads_bani || 0) / 100));
    expenses(
      c
        ? String(
            (c.extra_bani - c.transport_bani - c.assembly_bani - c.ads_bani) /
              100,
          )
        : "0",
    );
  }
  function change(id: string, rows: Price[] = data.costs) {
    choose(id);
    setEdit(false);
    preview([]);
    issues([]);
    move(0);
    selectProduct(pid, rows, id);
  }
  useEffect(() => {
    if (!token) return;
    let live = true;
    api()
      .then((r) => {
        if (live) {
          setData(r);
          change(r.suppliers[0]?.id || "", r.costs);
        }
      })
      .catch((e) => {
        if (live) status(e.message);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [token]);
  async function saveSupplier(form: HTMLFormElement) {
    const f = new FormData(form);
    const fields = {
      name: String(f.get("name")).trim(),
      representative: String(f.get("representative")).trim(),
      contract_ref: String(f.get("contract_ref")).trim(),
      terms: String(f.get("terms")).trim(),
      contact: String(f.get("contact")).trim(),
      lead_days: f.get("days") ? Number(f.get("days")) : null,
    };
    if (!fields.name) return;
    setBusy(true);
    try {
      const id = edit ? selected : undefined;
      const result = token
        ? await api({ action: "supplier", id, ...fields })
        : { id: id || crypto.randomUUID() };
      setData({
        ...data,
        suppliers: [
          ...data.suppliers.filter((x) => x.id !== result.id),
          { ...fields, id: result.id },
        ],
      });
      change(result.id);
      form.reset();
      status("Furnizor salvat.");
    } catch (e) {
      status((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function saveCosts(rows: Cost[]) {
    if (!supplier || !rows.length) return;
    setBusy(true);
    try {
      if (token) await api({ action: "costs", supplier_id: selected, rows });
      const ids = new Set(rows.map((x) => x.product_id));
      const updated = [
        ...data.costs.filter(
          (x) => x.supplier_id !== selected || !ids.has(x.product_id),
        ),
        ...rows.map((r) => ({ ...r, supplier_id: selected })),
      ];
      setData({ ...data, costs: updated });
      selectProduct(pid, updated);
      preview([]);
      issues([]);
      status("Costuri salvate pentru " + rows.length + " produse.");
      return true;
    } catch (e) {
      status((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function split(id: number, b: number, title: string) {
    const old = saved.get(id);
    return old && old.product_title === title && old.extra_bani === b
      ? {
          transport_bani: old.transport_bani,
          assembly_bani: old.assembly_bani,
          ads_bani: old.ads_bani,
        }
      : { transport_bani: 0, assembly_bani: 0, ads_bani: 0 };
  }
  function proposed(x:Cost){return listPrice(x.purchase_bani+x.extra_bani,target,discounts.get(x.product_id)||0)}
  async function apply() {
    const changes = new Map(batch.map((x) => [x.product_id, x]));
    const products = content.products.map((p) => {
      const c = changes.get(p.id);
      if (!c) return p;
      const n = stocks.get(p.id);
      return {
        ...p,
        ...(pricing ? { price: proposed(c) } : {}),
        ...(n === undefined
          ? {}
          : {
              stockCount: n,
              stock:
                n === 0
                  ? "Indisponibil|Нет в наличии"
                  : n < 0
                    ? "De confirmat|Уточняется"
                    : "În stoc|В наличии",
            }),
      };
    });
    if ((await saveCosts(batch)) && (pricing || stocks.size)) {
      draft(products);
      status(
        "Costuri salvate. Verifică schița în Produse și apasă Salvează catalogul.",
      );
    }
  }
  async function read(file: File) {
    preview([]);
    issues([]);
    status("");
    setBusy(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw Error("Limita este de 5 MB.");
      const stockMap = new Map<number, number>();
      const csv = Papa.parse<Record<string, string>>(
        await (await sheet(file)).text(),
        {
          header: true,
          skipEmptyLines: "greedy",
          transformHeader: (h) => h.trim().toLowerCase(),
        },
      );
      if (
        csv.errors.length ||
        !csv.data.length ||
        csv.data.length > 5000 ||
        ![
          "product_id,cost_mdl,extra_mdl",
          "product_id,cost_mdl,extra_mdl,stock",
        ].includes(
          (csv.meta.fields || [])
            .slice()
            .sort(
              (a, b) =>
                ["product_id", "cost_mdl", "extra_mdl", "stock"].indexOf(a) -
                ["product_id", "cost_mdl", "extra_mdl", "stock"].indexOf(b),
            )
            .join(","),
        )
      )
        throw Error(
          "Verifică antetul, separatorul și limita de 5.000 de rânduri.",
        );
      const seen = new Set<number>(),
        bad: string[] = [],
        rows: Cost[] = [];
      csv.data.forEach((r, i) => {
        const id = Number(r.product_id),
          p = products.get(id),
          a = cents(r.cost_mdl),
          b = cents(r.extra_mdl);
        if (r.stock?.trim()) {
          const n = Number(r.stock);
          if (
            !/^(?:-1|[0-9]+)$/.test(r.stock.trim()) ||
            !Number.isSafeInteger(n)
          )
            bad.push("Stoc invalid pe rândul " + (i + 2));
          else stockMap.set(id, n);
        }
        if (
          !/^\d+$/.test(r.product_id.trim()) ||
          !p ||
          seen.has(id) ||
          !(a > 0) ||
          !Number.isFinite(b)
        )
          bad.push(
            "Rând " +
              (i + 2) +
              " · " +
              (!p || !r.product_id.trim()
                ? "ID necunoscut"
                : seen.has(id)
                  ? "ID repetat"
                  : "Verifică ID-ul și costurile."),
          );
        else
          rows.push({
            product_id: id,
            product_title: p.title,
            purchase_bani: a,
            extra_bani: b,
            ...split(id, b, p.title),
          });
        seen.add(id);
      });
      issues(bad);
      if (!bad.length) {
        setStocks(stockMap);
        auto(false);
        preview(rows);
      }
    } catch (e) {
      issues([(e as Error).message]);
    } finally {
      setBusy(false);
    }
  }
  const alternatives = data.costs
    .filter((x) => x.product_id === pid && x.product_title === current?.title)
    .sort(
      (a, b) => a.purchase_bani + a.extra_bani - b.purchase_bani - b.extra_bani,
    );
  return (
    <section className="admin-section procurement">
      <div className="admin-heading">
        <div>
          <h2>Furnizori și marje</h2>
          <p>Costuri interne în MDL. Prețurile de vânzare rămân neschimbate.</p>
        </div>
      </div>
      {!token && (
        <p className="pc-note">
          Demo local · datele se pierd la ieșirea din acest modul.
        </p>
      )}
      <p role="status">{busy ? "Se procesează…" : msg}</p>
      <fieldset disabled={busy}>
        <div className="pc-block">
          <h3>Furnizor</h3>
          <div className="pc-row">
            <select
              aria-label="Furnizor activ"
              value={selected}
              onChange={(e) => {
                change(e.target.value);
                status("");
              }}
            >
              <option value="">Adaugă furnizor</option>
              {data.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {supplier && (
              <button onClick={() => setEdit(!edit)}>
                {edit ? "Anulează" : "Editează"}
              </button>
            )}
          </div>
          {supplier && !edit ? (
            <p>
              {[
                supplier.representative,
                supplier.contact,
                supplier.contract_ref,
                supplier.lead_days !== null
                  ? supplier.lead_days + " zile până la livrare"
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}{" "}
              · {costs.length} produse cu preț de achiziție
            </p>
          ) : (
            <form
              key={selected}
              onSubmit={(e) => {
                e.preventDefault();
                void saveSupplier(e.currentTarget);
              }}
            >
              <label>
                Denumire
                <input
                  required
                  name="name"
                  maxLength={150}
                  defaultValue={supplier?.name}
                />
              </label>
              <label>
                Telefon sau email
                <input
                  name="contact"
                  maxLength={250}
                  defaultValue={supplier?.contact}
                />
              </label>
              <label>
                Termen în zile
                <input
                  name="days"
                  type="number"
                  min="0"
                  max="3650"
                  defaultValue={supplier?.lead_days ?? ""}
                />
              </label>
              <label>
                Persoană de contact
                <input
                  name="representative"
                  maxLength={150}
                  defaultValue={supplier?.representative}
                />
              </label>
              <label>
                Număr și dată contract
                <input
                  name="contract_ref"
                  maxLength={150}
                  defaultValue={supplier?.contract_ref}
                />
              </label>
              <label style={{ flexBasis: "100%" }}>
                Condiții comerciale, plată, livrare și garanție
                <textarea
                  name="terms"
                  maxLength={3000}
                  rows={4}
                  defaultValue={supplier?.terms}
                />
              </label>
              <button className="green">Salvează furnizorul</button>
            </form>
          )}
        </div>
        {supplier && !edit && (
          <div className="pc-block">
            {supplier.terms && (
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {supplier.terms}
              </p>
            )}
            <Contracts key={supplier.id} token={token} id={supplier.id} />
          </div>
        )}
        {supplier && !edit && current && (
          <>
            <div className="pc-block">
              <h3>Calcul pe produs</h3>
              <p>
                Introdu costurile suportate de magazin pentru o unitate, în MDL.
                Împarte cheltuielile comune între produsele din comandă.
              </p>
              <div className="pc-row">
                <input
                  type="search"
                  aria-label="Caută în catalog"
                  placeholder="Nume sau ID"
                  value={search}
                  onChange={(e) => {
                    filter(e.target.value);
                    move(0);
                  }}
                />
                <select
                  aria-label="Produs"
                  value={pid}
                  onChange={(e) => selectProduct(Number(e.target.value))}
                >
                  {!filtered.includes(current) && (
                    <option value={pid}>{current.title.split("|")[0]}</option>
                  )}
                  {filtered.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} · {p.title.split("|")[0]}
                    </option>
                  ))}
                </select>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (valid)
                    void saveCosts([
                      {
                        product_id: pid,
                        product_title: current.title,
                        purchase_bani: cents(price),
                        extra_bani: extras,
                        transport_bani: cents(transport),
                        assembly_bani: cents(assembly),
                        ads_bani: cents(ads),
                      },
                    ]);
                }}
              >
                <label>
                  Achiziție, MDL
                  <input
                    name="purchase"
                    required
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => input(e.target.value)}
                  />
                </label>
                <label>
                  Transport
                  <input
                    name="transport"
                    inputMode="decimal"
                    required
                    value={transport}
                    onChange={(e) => setTransport(e.target.value)}
                  />
                </label>
                <label>
                  Montaj
                  <input
                    name="assembly"
                    inputMode="decimal"
                    required
                    value={assembly}
                    onChange={(e) => setAssembly(e.target.value)}
                  />
                </label>
                <label>
                  Publicitate
                  <input
                    name="ads"
                    inputMode="decimal"
                    required
                    value={ads}
                    onChange={(e) => setAds(e.target.value)}
                  />
                </label>
                <label>
                  Alte costuri pe unitate
                  <input
                    name="extras"
                    required
                    inputMode="decimal"
                    value={extra}
                    onChange={(e) => expenses(e.target.value)}
                  />
                </label>
                <button className="green" disabled={!valid}>
                  Salvează costul
                </button>
              </form>
              <div className="pc-metrics">
                {[
                  ["Vânzare după reducere", ron(sale(pid))],
                  ["Cost total", valid ? ron(total) : "—"],
                  ["Câștig estimat", valid ? ron(sale(pid) - total) : "—"],
                  ["Marjă", valid ? margin(sale(pid), total) : "—"],
                  [
                    "Adaos",
                    valid
                      ? (((sale(pid) - total) * 100) / total).toFixed(1) + "%"
                      : "—",
                  ],
                ].map(([title, value]) => (
                  <div key={title}>
                    <small>{title}</small>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
              <label>
                Marjă țintă pentru simulare (%)
                <input
                  name="target"
                  inputMode="decimal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                />
              </label>
              {valid &&
                (!Number.isFinite(minimum) ? (
                  <p>Introdu o marjă între 0 și 99,99%.</p>
                ) : (
                  <p className={limit < 0 ? "pc-alert" : "pc-note"}>
                    Preț minim pentru marja dorită <b>{ron(minimum)}</b> ·{" "}
                    {limit < 0
                      ? "Majorare necesară"
                      : "Reducere suplimentară maximă"}{" "}
                    <b>{ron(Math.abs(limit))}</b>
                  </p>
                ))}
              {valid && total >= sale(pid) && (
                <p className="pc-alert">
                  Prețul de vânzare nu lasă profit la costurile introduse.
                </p>
              )}
              <small>
                Estimare pe baza catalogului deschis și a costurilor introduse.
                Nu include automat cupoane, taxe sau cheltuieli generale.
              </small>
              {alternatives.length > 0 && (
                <>
                  <h4>Oferte salvate pentru acest produs</h4>
                  {alternatives.map((c) => (
                    <button
                      className="pc-alt"
                      key={c.supplier_id}
                      onClick={() => change(c.supplier_id)}
                    >
                      {data.suppliers.find((s) => s.id === c.supplier_id)?.name}
                      <b>{ron(c.purchase_bani + c.extra_bani)}</b>
                    </button>
                  ))}
                </>
              )}
            </div>
            <div className="pc-block">
              <h3>Import costuri · {supplier.name}</h3>
              <p>
                Excel XLSX sau CSV cu product_id, cost_mdl, extra_mdl. Coloana
                opțională stock înlocuiește stocul magazinului pentru ID-urile
                indicate. Gol păstrează stocul, 0 indisponibil, -1 de confirmat.
                Folosește ID-urile NovaMobil. Completează 0 pentru costuri
                suplimentare inexistente. Salvează produsele în catalog înainte
                de import. extra_mdl include transportul, montajul, publicitatea
                și alte costuri. Dacă modifici totalul în CSV, întreaga sumă
                trece la alte costuri.
              </p>
              <div className="pc-row">
                <a
                  download="costuri.csv"
                  href={
                    "data:text/csv;charset=utf-8," +
                    encodeURIComponent(
                      "product_id,cost_mdl,extra_mdl,stock\n" +
                        content.products
                          .map((p) =>
                            [
                              p.id,
                              saved.has(p.id)
                                ? saved.get(p.id)!.purchase_bani / 100
                                : "",
                              saved.has(p.id)
                                ? saved.get(p.id)!.extra_bani / 100
                                : 0,
                              "",
                            ].join(","),
                          )
                          .join("\n"),
                    )
                  }
                >
                  Descarcă model cu ID-uri
                </a>
                <button
                  type="button"
                  disabled={!costs.length}
                  onClick={() => {
                    issues([]);
                    setStocks(new Map());
                    auto(true);
                    preview(
                      costs
                        .filter(
                          (c) =>
                            products.get(c.product_id)?.title ===
                            c.product_title,
                        )
                        .map(
                          ({
                            supplier_id,
                            product_id,
                            product_title,
                            purchase_bani,
                            extra_bani,
                            transport_bani,
                            assembly_bani,
                            ads_bani,
                          }) => ({
                            product_id,
                            product_title,
                            purchase_bani,
                            extra_bani,
                            transport_bani,
                            assembly_bani,
                            ads_bani,
                          }),
                        ),
                    );
                  }}
                >
                  Recalculează din costurile salvate
                </button>
                <input
                  aria-label="Fișier de costuri"
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void read(f);
                    e.target.value = "";
                  }}
                />
              </div>
              {errors.length > 0 && (
                <div className="pc-alert">
                  {errors.length} erori. Import blocat.
                  {errors.slice(0, 15).map((x) => (
                    <div key={x}>{x}</div>
                  ))}
                </div>
              )}
              {batch.length > 0 && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={pricing}
                      onChange={(e) => auto(e.target.checked)}
                    />
                    Calculează prețurile de vânzare cu marja țintă
                  </label>
                  {pricing && (
                    <label>
                      Marjă pentru lot (%)
                      <input
                        name="batchMargin"
                        value={goal}
                        onChange={(e) => setGoal(e.target.value)}
                      />
                    </label>
                  )}
                  <p>
                    {stocks.size} stocuri de înlocuit. Prețurile se rotunjesc în
                    sus la leu și includ efectul reducerii din catalog.
                    Costurile se salvează imediat la aplicare, iar prețurile și
                    stocurile intră în schiță.
                  </p>
                  <p>
                    {batch.length} rânduri ·{" "}
                    {batch.filter((x) => saved.has(x.product_id)).length}{" "}
                    actualizări ·{" "}
                    {
                      batch.filter(
                        (x) =>
                          sale(x.product_id) <= x.purchase_bani + x.extra_bani,
                      ).length
                    }{" "}
                    fără profit
                  </p>
                  <div className="pc-preview">
                    {batch.map((x) => (
                      <p key={x.product_id}>
                        #{x.product_id} · {x.product_title.split("|")[0]} ·{" "}
                        {saved.has(x.product_id)
                          ? ron(
                              saved.get(x.product_id)!.purchase_bani +
                                saved.get(x.product_id)!.extra_bani,
                            )
                          : "Nou"}{" "}
                        → {ron(x.purchase_bani + x.extra_bani)}
                        {pricing && (
                          <strong>
                            {" "}
                            · Preț de listă {
                              products.get(x.product_id)?.price
                            }{" "}
                            → {proposed(x)} MDL
                          </strong>
                        )}
                        {stocks.has(x.product_id) && (
                          <strong>
                            {" "}
                            · Stoc {
                              products.get(x.product_id)?.stockCount
                            } → {stocks.get(x.product_id)}
                          </strong>
                        )}
                      </p>
                    ))}
                  </div>
                  <div className="pc-row">
                    <button
                      className="green"
                      disabled={
                        pricing &&
                        batch.some((x) => !Number.isSafeInteger(proposed(x)))
                      }
                      onClick={apply}
                    >
                      Aplică importul
                    </button>
                    <button onClick={() => preview([])}>
                      Anulează importul
                    </button>
                  </div>
                </>
              )}
            </div>
            <div className="pc-block">
              <h3>Catalog · {filtered.length} produse</h3>
              {filtered.slice(page * 20, page * 20 + 20).map((p) => {
                const row = saved.get(p.id),
                  v =
                    row && row.product_title === p.title
                      ? row.purchase_bani + row.extra_bani
                      : null;
                return (
                  <button
                    className="pc-alt"
                    key={p.id}
                    onClick={() => {
                      selectProduct(p.id);
                      document.querySelector(".procurement")?.scrollIntoView();
                    }}
                  >
                    <span>
                      #{p.id} · {p.title.split("|")[0]}
                    </span>
                    <small>
                      {v
                        ? ron(v) + " · " + margin(sale(p.id), v)
                        : row
                          ? "Reconfirmă produsul"
                          : "Fără cost"}
                    </small>
                  </button>
                );
              })}
              <div className="pc-row">
                <button disabled={!page} onClick={() => move(page - 1)}>
                  Înapoi
                </button>
                <button
                  disabled={(page + 1) * 20 >= filtered.length}
                  onClick={() => move(page + 1)}
                >
                  Înainte
                </button>
              </div>
            </div>
          </>
        )}
      </fieldset>
    </section>
  );
}
