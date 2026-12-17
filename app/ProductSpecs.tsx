"use client";
import { useState } from "react";
import { features, type Feature } from "./lib/features";
import type { items } from "./data";
import styles from "./ProductSpecs.module.css";

type Product = (typeof items)[number];
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
const headings = [
  "Varianta aleasă|Выбранный вариант",
  "Dimensiuni și capacitate|Размеры и вместимость",
  "Materiale și construcție|Материалы и конструкция",
  "Dotări și detalii|Оснащение и детали",
  "Producător și întreținere|Производитель и уход",
  "Ambalare și montaj|Упаковка и сборка",
  "Componența pachetului|Комплектация",
];
function group(name: string) {
  const key = normalize(name.split("|")[0]);
  if (/inclus|componenta setului|continutul pachetului/.test(key)) return 6;
  if (/colet|montaj|ambalare|fixare pe perete|greutate neta/.test(key))
    return 5;
  if (/producator|tara de origine|garantie|intretinere|colectie/.test(key))
    return 4;
  if (
    /inaltime|adancime|latime|diametru|dimensiuni|sarcina|locuri|suprafata de dormit|lungime|spatiu sub|diagonala/.test(
      key,
    )
  )
    return 1;
  if (
    /material|tapiterie|umplutura|compozitie|densitate|arcuri|grosime|rigiditate/.test(
      key,
    )
  )
    return 2;
  return 3;
}
type Props = {
  product: Product;
  ru: boolean;
  size: number;
  color: number;
  demo?: boolean;
};
export default function ProductSpecs({
  product,
  ru,
  size,
  color,
  demo,
}: Props) {
  const [query, set] = useState("");
  const t = (s: string) => s.split("|")[Number(ru)] || s.split("|")[0];
  const extra = features(product);
  const groups: Feature[][] = headings.map(() => []);
  groups[0] = [
    {
      name: "Dimensiuni selectate|Выбранный размер",
      value: product.sizes.split(";")[size] + t(" cm| см"),
    },
    {
      name: "Culoare selectată|Выбранный цвет",
      value: product.colors.split(";")[color],
    },
    { name: "Material|Материал", value: product.material },
    { name: "Cod produs|Код товара", value: String(product.id) },
  ];
  for (const f of extra) groups[group(f.name)].push(f);
  const term = extra.length >= 8 ? normalize(query) : "";
  const visible = groups.map((rows) =>
    rows.filter((f) => normalize(t(f.name) + " " + t(f.value)).includes(term)),
  );
  const count = visible.flat().length;
  return (
    <section className={"specifications " + styles.panel} tabIndex={-1}>
      <h2>{t("Caracteristici|Характеристики")}</h2>
      {demo && (
        <p className={styles.note}>
          {t(
            "Date demonstrative. Specificațiile reale se confirmă cu furnizorul.|Демонстрационные данные. Характеристики уточняются у поставщика.",
          )}
        </p>
      )}
      {extra.length >= 8 && (
        <div className={styles.search}>
          <input
            type="search"
            placeholder={t("Caută în caracteristici|Поиск по характеристикам")}
            aria-label={t("Caută în caracteristici|Поиск по характеристикам")}
            value={query}
            onChange={(e) => set(e.target.value)}
          />
          {query && (
            <button type="button" onClick={() => set("")}>
              {t("Arată toate|Показать все")}
            </button>
          )}
          <span role="status">
            {count
              ? count + " / " + (extra.length + 4)
              : t("Nicio potrivire|Ничего не найдено")}
          </span>
        </div>
      )}
      <div className={styles.groups}>
        {visible.map((rows, i) =>
          rows.length ? (
            <div className={styles.block} key={i}>
              <h3>{t(headings[i])}</h3>
              <dl>
                {rows.map(({ name, value }) => (
                  <div key={name}>
                    <dt>{t(name)}</dt>
                    <dd>{t(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null,
        )}
      </div>
    </section>
  );
}
