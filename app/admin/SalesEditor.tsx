import { useState } from "react";
import { defaults, type Product, type Strategy } from "../lib/sales";
export default function SalesEditor({
  product,
  products,
  change,
}: {
  product: Product;
  products: Product[];
  change: (s: Strategy) => void;
}) {
  const [open, toggle] = useState(false);
  const [query, search] = useState("");
  const s = product.sales ?? defaults;
  const title = (x: Product) =>
    "#" + x.id + " · " + x.title.split("|")[0] + " · " + x.price + " MDL";
  const matches = (x: Product) =>
    x.id !== product.id &&
    title(x).toLowerCase().includes(query.trim().toLowerCase());
  return (
    <details
      className="sale-editor"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        Strategie de vânzare ·{" "}
        {s.mode === "auto"
          ? "Automată"
          : s.mode === "off"
            ? "Oprită"
            : "Manuală"}
      </summary>
      {open && (
        <>
          <label>
            Recomandări pe produs și în coș
            <select
              value={s.mode}
              onChange={(e) =>
                change({
                  ...defaults,
                  mode: e.target.value as Strategy["mode"],
                })
              }
            >
              <option value="auto">Automate</option>
              <option value="manual">Aleg produsele</option>
              <option value="off">Oprite</option>
            </select>
          </label>
          {s.mode === "auto" && (
            <p>
              Accesorii după categorie și o alternativă din aceeași
              subcategorie, cu până la 35% mai scumpă.
            </p>
          )}
          {s.mode === "manual" && (
            <>
              <label>
                Caută după nume sau ID
                <input
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <label>
                Alternativă superioară · aceeași categorie
                <select
                  value={s.upgrade ?? ""}
                  onChange={(e) =>
                    change({
                      ...s,
                      upgrade: e.target.value === "" ? null : +e.target.value,
                    })
                  }
                >
                  <option value="">Fără alternativă</option>
                  {products
                    .filter(
                      (x) =>
                        x.id === s.upgrade ||
                        (x.category === product.category &&
                          matches(x) &&
                          !s.extras.includes(x.id)),
                    )
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {title(x)}
                      </option>
                    ))}
                </select>
              </label>
              <p>
                Alternativa apare doar dacă prețul după reduceri este mai mare.
                Prețurile din listă sunt cele de bază.
              </p>
              <label>
                Produse complementare · maximum 3
                <select
                  value=""
                  disabled={s.extras.length >= 3}
                  onChange={(e) => {
                    if (e.target.value !== "")
                      change({ ...s, extras: [...s.extras, +e.target.value] });
                  }}
                >
                  <option value="">Adaugă în ordinea afișării</option>
                  {products
                    .filter(
                      (x) =>
                        matches(x) &&
                        x.id !== s.upgrade &&
                        !s.extras.includes(x.id),
                    )
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {title(x)}
                      </option>
                    ))}
                </select>
              </label>
              {s.extras.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() =>
                    change({ ...s, extras: s.extras.filter((n) => n !== id) })
                  }
                >
                  Elimină ·{" "}
                  {products.find((x) => x.id === id)?.title.split("|")[0]}
                </button>
              ))}
            </>
          )}
          <small>
            Selectorul pat + saltea rămâne separat pe pagina patului. Schimbarea
            modului resetează lista manuală.
          </small>
        </>
      )}
    </details>
  );
}
