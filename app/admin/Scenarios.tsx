"use client";
import { useState } from "react";
import { scenario, plan } from "./profitMath";
const money = (n: number) =>
  (n / 100).toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
export function Target({
  sales,
  count,
  unknown,
  target,
}: {
  sales: number;
  count: number;
  unknown: number;
  target: number;
}) {
  const [orders, change] = useState("30");
  const valid = /^[1-9]\d{0,4}$/.test(orders);
  const known = count - unknown;
  const r = plan(target || 40000000, sales, known, Number(orders));
  return (
    <section className="pc-block">
      <h3>Plan de vânzări · {money(target || 40000000)}</h3>
      {!target && (
        <p>
          Scenariu orientativ de 400 000 MDL. Poți salva altă țintă în
          formularul de mai sus.
        </p>
      )}
      <label>
        Livrări planificate în total
        <input
          type="number"
          min="1"
          max="99999"
          value={orders}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      {unknown > 0 && (
        <p role="status">
          Calcul parțial. Excludem {unknown} livrări fără valoare cunoscută.
        </p>
      )}
      {!valid ? (
        <p>Introdu un număr întreg între 1 și 99 999.</p>
      ) : (
        <div aria-live="polite">
          <p>
            {known} livrări cu total cunoscut · {money(sales)}.{" "}
            {known > 0 && "Media actuală " + money(sales / known) + "."}
          </p>
          {r.gap === 0 ? (
            <strong>Ținta valorică este atinsă.</strong>
          ) : (
            <>
              <p>Mai sunt necesari {money(r.gap)}.</p>
              <strong>
                {r.average === null
                  ? "Ai atins numărul planificat. Mărește numărul de livrări pentru a recalcula media."
                  : "Media necesară pentru următoarele " +
                    r.left +
                    " livrări este de " +
                    money(r.average) +
                    "."}
              </strong>
              {r.needed !== null && (
                <p>La media actuală ar mai fi necesare {r.needed} livrări.</p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
type Row = {
  product_id: number;
  product_title: string;
  supplier_id: string;
  price: number;
  cost: number;
  purchase_bani: number;
  extra_bani: number;
};
export function Compare({
  offers,
  names,
  margin,
}: {
  offers: Row[];
  names: Map<string, string>;
  margin: number;
}) {
  const [query, search] = useState(""),
    [id, pick] = useState(""),
    [discount, setD] = useState("0"),
    [ads, setA] = useState("0");
  const items = [
    ...new Map(offers.map((o) => [o.product_id, o])).values(),
  ].filter((o) =>
    (o.product_id + " " + o.product_title)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const current = items.find((o) => String(o.product_id) === id) ?? items[0];
  const rows = offers
    .filter((o) => o.product_id === current?.product_id)
    .sort((a, b) => a.cost - b.cost);
  const ad = Math.round(Number(ads.replace(",", ".")) * 100);
  const valid =
    /^\d{1,2}$/.test(discount) && /^\d{1,8}([.,]\d{1,2})?$/.test(ads);
  return (
    <section className="pc-block">
      <h3>Simulator de reducere și publicitate</h3>
      <p>
        Oferte salvate pentru produsul ales. Reducerea se aplică prețului
        curent, după promoțiile pe produs. Bugetul suplimentar se adaugă
        costurilor deja introduse pe unitate. Simularea nu modifică magazinul.
      </p>
      {!offers.length ? (
        <p>
          Introdu costurile în Furnizori și marje pentru a compara ofertele.
        </p>
      ) : (
        <>
          <div className="pc-row">
            <label>
              Caută produs sau cod
              <input
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  pick("");
                }}
              />
            </label>
            {current && (
              <label>
                Produs
                <select
                  style={{ maxWidth: "100%" }}
                  value={current.product_id}
                  onChange={(e) => pick(e.target.value)}
                >
                  {items.map((o) => (
                    <option key={o.product_id} value={o.product_id}>
                      #{o.product_id} {o.product_title.split("|")[0]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Reducere suplimentară, %
              <input
                type="number"
                min="0"
                max="99"
                value={discount}
                onChange={(e) => setD(e.target.value)}
              />
            </label>
            <label>
              Publicitate suplimentară, MDL
              <input
                inputMode="decimal"
                value={ads}
                onChange={(e) => setA(e.target.value)}
              />
            </label>
          </div>
          <div aria-live="polite">
            {!current ? (
              <p>Niciun produs găsit.</p>
            ) : !valid ? (
              <p>
                Reducerea trebuie să fie un număr întreg între 0 și 99. Introdu
                un cost pozitiv sau zero, cu maximum două zecimale.
              </p>
            ) : (
              <>
                <p>
                  Preț curent {money(current.price)} · marjă minimă{" "}
                  {margin / 100}% · {rows.length} oferte în ordinea costului
                  total.
                </p>
                {rows.map((o) => {
                  const x = scenario(
                    o.price,
                    o.cost,
                    margin,
                    Number(discount),
                    ad,
                  );
                  return (
                    <article key={o.supplier_id}>
                      <h4>
                        {names.get(o.supplier_id) || "Furnizor fără nume"}
                      </h4>
                      <p>
                        Achiziție {money(o.purchase_bani)} · alte costuri{" "}
                        {money(o.extra_bani)} · publicitate adăugată {money(ad)}
                      </p>
                      <p>
                        Vânzare {money(x.net)} · cost total {money(o.cost + ad)}
                      </p>
                      <strong>
                        Profit estimat {money(x.profit)} ·{" "}
                        {x.net
                          ? "marjă " +
                            ((100 * x.profit) / x.net).toFixed(2) +
                            "%"
                          : "preț zero"}
                      </strong>
                      <p style={{ color: x.ok ? "#007a53" : "#982c20" }}>
                        {x.ok
                          ? "Prag respectat. Buget suplimentar disponibil " +
                            money(x.room)
                          : !x.net
                            ? "Preț invalid."
                            : "Sub prag. Redu costurile cu " +
                              money(-x.room) +
                              " pentru a atinge marja."}
                      </p>
                    </article>
                  );
                })}
                <small>
                  Estimare pe unitate înainte de taxe și cheltuieli generale. Nu
                  include reducerile la nivel de coș.
                </small>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
