"use client";
import { useState } from "react";
import type { items } from "./data";
import { features } from "./lib/features";
import s from "./ProductGuide.module.css";
type P = (typeof items)[number];
type Props = { p: P; t: (x: string) => string };
export function Plan({ p, t, size }: { size: number } & Props) {
  const label = p.sizes.split(";")[size] || "";
  const m = label.match(
    /^\s*(\d+(?:[.,]\d+)?)\s*[×xх]\s*(\d+(?:[.,]\d+)?)\s*(?:cm|см)?\s*$/i,
  );
  if (!m) return <strong>{label}</strong>;
  const [a, b] = m.slice(1).map((x) => Number(x.replace(",", ".")));
  if (!(a > 0 && b > 0)) return null;
  const k = Math.min(202 / a, 108 / b),
    w = a * k,
    h = b * k,
    x = 133 - w / 2,
    y = 103 - h / 2;
  const unit = t(" cm| см");
  return (
    <figure className={s.plan}>
      <svg viewBox="0 0 320 176" role="img" aria-label={label + unit}>
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx="3"
          fill="#fff4ef"
          stroke="#ff4d1f"
          strokeWidth="1.5"
        />
        <path
          stroke="#102e50"
          fill="none"
          d={`M${x} 30h${w}m0 -5v10M${x} 25v10M249 ${y}v${h}m-5 0h10M244 ${y}h10`}
        />
        <g textAnchor="middle" fontSize="15" fontWeight="600" fill="#102e50">
          <text x="133" y="20">
            {m[1] + unit}
          </text>
          <text x="284" y="108">
            {m[2] + unit}
          </text>
        </g>
      </svg>
      <figcaption>
        {t(
          "Proporțiile celor două dimensiuni declarate. Verifică separat gabaritul exterior.|Пропорции двух указанных размеров. Уточните внешние габариты отдельно.",
        )}
      </figcaption>
    </figure>
  );
}
export function Finish({
  p,
  t,
  all,
  link,
}: { all: P[]; link: (id: number) => string } & Props) {
  const [filter, set] = useState("");
  const others = all.filter(
    (a) => a.category === p.category && a.material !== p.material,
  );
  const materials = Array.from(new Set(others.map((a) => a.material)));
  return (
    <div className={s.finish}>
      <strong>
        {t("Material|Материал")} · {t(p.material)}
      </strong>
      {materials.length > 0 && (
        <>
          <label>
            {t("Alte modele după material|Другие модели по материалу")}
            <select value={filter} onChange={(e) => set(e.target.value)}>
              <option value="">
                {t("Alege materialul|Выберите материал")}
              </option>
              {materials.map((v) => (
                <option key={v} value={v}>
                  {t(v)}
                </option>
              ))}
            </select>
          </label>
          {filter && (
            <div className={s.list}>
              {others
                .filter((a) => a.material === filter)
                .map((a) => (
                  <a key={a.id} href={link(a.id)}>
                    <img
                      loading="lazy"
                      width="48"
                      height="48"
                      src={a.image}
                      alt=""
                    />
                    {t(a.title)}
                  </a>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
export function Contents({ p, t, bed }: Props & { bed: boolean }) {
  const rows = features(p).filter((f) =>
    /inclus|componența setului|conținutul pachetului/i.test(
      f.name.split("|")[0],
    ),
  );
  const missing = bed
    ? [
        "Saltea inclusă|Матрас в комплекте",
        "Somieră inclusă|Основание в комплекте",
      ].filter(
        (key) => !rows.some((f) => f.name.split("|")[0] === key.split("|")[0]),
      )
    : [];
  return (
    <details className="nm-measure" data-contents="">
      <summary>{t("Ce include prețul?|Что входит в цену?")}</summary>
      <p>
        {t("Preț de bază pentru|Базовая цена за")} <strong>{t(p.title)}</strong>
      </p>
      {rows.map((f) => (
        <p key={f.name}>
          {t(f.name)} · <b>{t(f.value)}</b>
        </p>
      ))}
      {missing.map((key) => (
        <p key={key}>
          {t(key)} · {t("De confirmat|Уточняется")}
        </p>
      ))}
      {!rows.length && !bed && (
        <p>
          {t(
            "Confirmă cu noi ce piese și accesorii din fotografie fac parte din ofertă.|Уточните, какие предметы и аксессуары на фото входят в комплект.",
          )}
        </p>
      )}
      <p>
        {t(
          "Produsele adăugate separat se plătesc în plus. Verifică livrarea și montajul în calculator.|Дополнительные товары оплачиваются отдельно. Проверьте доставку и сборку в калькуляторе.",
        )}
      </p>
    </details>
  );
}
