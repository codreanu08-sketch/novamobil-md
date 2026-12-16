"use client";
import { useEffect, useState } from "react";
import { seed, type Catalog } from "../data";
import type { Offer } from "../lib/reports";
import { appendCampaign, propose } from "../lib/campaign";
const demoCosts = seed.products.map((p, i) => ({
  supplier_id: "demo",
  product_id: p.id,
  product_title: p.title,
  purchase_bani: Math.round(p.price * (i % 3 === 0 ? 87 : 65)),
  extra_bani: 10000,
}));
const money = (x: number) =>
  x.toLocaleString("ro-MD", { maximumFractionDigits: 2 }) + " MDL";
export default function Campaign({
  content,
  token,
  change,
}: {
  content: Catalog;
  token: string;
  change: (rows: Catalog["discounts"]) => void;
}) {
  const [offers, load] = useState<Offer[] | null>(token ? null : demoCosts),
    [error, fail] = useState(false),
    [reload, retry] = useState(0);
  const [cap, setCap] = useState("10"),
    [floor, setFloor] = useState("15"),
    [category, filter] = useState(""),
    [checked, select] = useState<number[]>([]),
    [limit, more] = useState(20);
  const [previous, undo] = useState<{
    before: Catalog["discounts"];
    after: Catalog["discounts"];
  } | null>(null);
  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch("/api/manage/procurement", {
      headers: { Authorization: token },
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const result = await r.json();
        if (active) load(result.costs);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [token, reload]);
  const catalog = token
    ? content
    : {
        ...content,
        products: content.products.map((p) => ({
          ...p,
          stockCount: p.stockCount === -1 ? 1 : p.stockCount,
        })),
      };
  const target = /^\d{1,2}([.,]\d{1,2})?$/.test(floor)
    ? Math.round(Number(floor.replace(",", ".")) * 100)
    : NaN;
  const { valid, eligible, excluded } = propose(
    catalog,
    offers || [],
    Number(cap),
    target,
    category,
  );
  const ids = new Set(checked);
  const chosen = eligible.filter((x) => ids.has(x.id));
  function reset() {
    select([]);
    more(20);
  }
  const summary = (ru: boolean) =>
    [
      ru
        ? "NovaMobil.md · Специальные предложения"
        : "NovaMobil.md · Oferte speciale",
      ...chosen.map((x) =>
        [
          x.title.split("|")[+ru] || x.title.split("|")[0],
          "−" + x.percent + "%",
          money(x.old) + " → " + money(x.price),
        ].join(" · "),
      ),
    ].join("\n");
  return (
    <section className="procurement">
      <div className="pc-block" style={{ marginBottom: 22 }}>
        <h3>Generator de campanii</h3>
        {!token && (
          <p className="pc-note">
            Simulare locală cu stocuri și costuri fictive. Nu se publică.
          </p>
        )}
        <p>
          Propunem cea mai mare reducere întreagă admisă pentru fiecare produs.
          Folosim cel mai mare cost salvat dintre furnizorii asociați, inclusiv
          cheltuielile suplimentare. Marja este estimată înainte de cupoane,
          taxe și cheltuieli generale.
        </p>
        <div className="pc-row">
          <label>
            Categorie promoție
            <select
              value={category}
              onChange={(e) => {
                filter(e.target.value);
                reset();
              }}
            >
              <option value="">Toate categoriile</option>
              {content.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title.split("|")[0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reducere maximă (%)
            <input
              type="number"
              min="1"
              max="99"
              value={cap}
              onChange={(e) => {
                setCap(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Marjă minimă (%)
            <input
              inputMode="decimal"
              value={floor}
              onChange={(e) => {
                setFloor(e.target.value);
                reset();
              }}
            />
          </label>
          {token && (
            <button
              onClick={() => {
                reset();
                fail(false);
                load(null);
                retry(reload + 1);
              }}
            >
              Actualizează costurile
            </button>
          )}
        </div>
        {error ? (
          <p role="alert">
            Costurile nu au putut fi citite. Actualizează costurile pentru a
            continua.
          </p>
        ) : !offers ? (
          <p>Se verifică ofertele furnizorilor…</p>
        ) : !valid ? (
          <p role="alert">
            Alege o reducere întreagă de 1–99% și o marjă de 0–99,99%.
          </p>
        ) : (
          <>
            <div className="pc-row">
              <strong>
                {eligible.length} eligibile · {chosen.length} selectate
              </strong>
              <button
                disabled={!eligible.length}
                onClick={() => select(eligible.map((x) => x.id))}
              >
                Selectează toate ({eligible.length})
              </button>
              <button disabled={!chosen.length} onClick={() => select([])}>
                Deselectează
              </button>
            </div>
            {eligible.slice(0, limit).map((x) => (
              <div
                className="pc-row"
                key={x.id}
                style={{ borderTop: "1px solid #dae5e3", paddingBlock: 10 }}
              >
                <label
                  style={{ display: "flex", alignItems: "center", gap: 8 }}
                >
                  <input
                    type="checkbox"
                    style={{
                      width: 20,
                      height: 20,
                      minHeight: 20,
                      flexShrink: 0,
                    }}
                    checked={ids.has(x.id)}
                    onChange={(e) =>
                      select(
                        e.target.checked
                          ? [...checked, x.id]
                          : checked.filter((id) => id !== x.id),
                      )
                    }
                  />
                  #{x.id} {x.title.split("|")[0]}
                </label>
                <b>
                  −{x.percent}% · {money(x.old)} → {money(x.price)}
                </b>
                <span>
                  Marjă {x.margin.toFixed(2)}% · câștig {money(x.profit / 100)}
                </span>
              </div>
            ))}
            {eligible.length > limit && (
              <button onClick={() => more(limit + 20)}>Vezi încă 20</button>
            )}
            {excluded.length > 0 && (
              <details>
                <summary>Produse excluse ({excluded.length})</summary>
                <div className="pc-preview">
                  {excluded.map((x) => (
                    <p key={x.id}>
                      #{x.id} {x.title.split("|")[0]} · {x.reason}
                    </p>
                  ))}
                </div>
              </details>
            )}
            {chosen.length > 0 && (
              <>
                <details>
                  <summary>
                    Texte promoționale RO / RU · verifică înainte de utilizare
                  </summary>
                  {[false, true].map((ru) => (
                    <textarea
                      key={String(ru)}
                      aria-label={ru ? "Text RU" : "Text RO"}
                      style={{ width: "100%" }}
                      readOnly
                      rows={4}
                      value={summary(ru)}
                    />
                  ))}
                </details>
                <button
                  className="green"
                  onClick={() => {
                    const after = appendCampaign(content.discounts, chosen);
                    undo({ before: content.discounts, after });
                    change(after);
                    reset();
                  }}
                >
                  Adaugă în schiță ({chosen.length})
                </button>
              </>
            )}
          </>
        )}
        {previous && content.discounts === previous.after && (
          <button
            onClick={() => {
              change(previous.before);
              undo(null);
            }}
          >
            Anulează ultimul lot din schiță
          </button>
        )}
        <small>
          Publicarea se face separat prin „Salvează catalogul”. Reducerile rămân
          active până la eliminarea lor manuală. Pragul se aplică doar
          generatorului.
        </small>
      </div>
    </section>
  );
}
