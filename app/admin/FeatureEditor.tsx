import { useId, useState } from "react";
import {
  features,
  featureOptions,
  presets,
  commonFeatures,
  validFeatures,
  type Feature,
} from "../lib/features";
import type { items } from "../data";
type Product = (typeof items)[number];
export default function FeatureEditor({
  product,
  products,
  title,
  change,
}: {
  product: Product;
  products: Product[];
  title: string;
  change: (values: Feature[]) => void;
}) {
  const id = useId();
  const [open, show] = useState(false);
  const list = features(product);
  const category = title
    .split("|")[0]
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const options = featureOptions(
    open ? products.filter((p) => p.category === product.category) : [],
  );
  const names = [
    ...new Set([
      ...(presets[category] || []),
      ...commonFeatures,
      ...options.keys(),
    ]),
  ].filter((n) => !list.some((f) => f.name === n));
  function update(i: number, v: Partial<Feature>) {
    change(list.map((f, k) => (k === i ? { ...f, ...v } : f)));
  }
  return (
    <details
      className="feature-editor"
      onToggle={(e) => show(e.currentTarget.open)}
    >
      <summary>Caracteristici și filtre · {list.length} din 24</summary>
      {open && (
        <>
          <p>
            Adaugă doar caracteristici verificate. Acestea apar în fișa
            produsului și în filtrele categoriei. Pentru valori numerice
            folosește aceeași cifră în ambele limbi.
          </p>
          <p>
            Primele două caracteristici apar pe card. Prima apare și în „În
            prim-plan”. Completează doar informații confirmate de furnizor.
          </p>
          {list.length < 24 && (
            <select
              aria-label="Adaugă o caracteristică"
              value=""
              onChange={(e) => {
                if (e.target.value)
                  change([...list, { name: e.target.value, value: "|" }]);
              }}
            >
              <option value="">Adaugă o caracteristică</option>
              {names.map((n) => (
                <option key={n} value={n}>
                  {n.split("|")[0]}
                </option>
              ))}
              <option value="|">Caracteristică nouă…</option>
            </select>
          )}
          {list.map((f, i) => (
            <div className="feature-pair" key={i}>
              {(["name", "value"] as const).map((field) =>
                ["RO", "RU"].map((lang, j) => {
                  const v = f[field].split("|");
                  const ref = id + "-" + i + "-" + j;
                  const hints = Array.from(options.get(f.name) || []);
                  return (
                    <label key={field + lang}>
                      {field === "name" ? "Filtru" : "Valoare"} {lang}
                      <input
                        maxLength={78}
                        list={field === "value" ? ref : undefined}
                        value={v[j] || ""}
                        onChange={(e) => {
                          v[j] = e.target.value.replaceAll("|", "");
                          const hint =
                            field === "value"
                              ? hints.find((h) => h.split("|")[j] === v[j])
                              : undefined;
                          update(i, { [field]: hint || v.join("|") });
                        }}
                      />
                      {field === "value" && (
                        <datalist id={ref}>
                          {hints.map((h) => (
                            <option key={h} value={h.split("|")[j]} />
                          ))}
                        </datalist>
                      )}
                    </label>
                  );
                }),
              )}
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => change([f, ...list.filter((_, k) => i !== k)])}
                >
                  Afișează prima
                </button>
              )}
              <button
                type="button"
                onClick={() => change(list.filter((_, k) => i !== k))}
              >
                Elimină caracteristica
              </button>
            </div>
          ))}
          {!validFeatures(product) && (
            <p role="alert">
              Completează ambele limbi și evită filtrele duplicate.
            </p>
          )}
        </>
      )}
    </details>
  );
}
