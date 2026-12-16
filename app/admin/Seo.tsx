"use client";
import { useMemo, useState } from "react";
import { auditProducts } from "../lib/seo";
import { shopPath } from "../paths";
import type { Catalog } from "../data";
export default function Seo({
  items,
  edit,
}: {
  items: Catalog["products"];
  edit: (id: number) => void;
}) {
  const rows = useMemo(() => auditProducts(items), [items]);
  const [q, search] = useState(""),
    [filter, choose] = useState(""),
    [n, more] = useState(20);
  const filtered = rows.filter(
    (r) =>
      (filter === "dup"
        ? r.duplicates.length
        : filter === "fix"
          ? r.issues.length
          : true) &&
      ("#" + r.p.id + " " + r.p.title)
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <section className="admin-section procurement">
      <h2>SEO · Calitatea catalogului</h2>
      <p>
        {rows.length} produse · {rows.filter((r) => r.issues.length).length} de
        verificat · {rows.filter((r) => r.duplicates.length).length} cu
        duplicate
      </p>
      <details className="pc-block">
        <summary>Cum se calculează scorul?</summary>
        <p>
          Scor intern de completare, fără legătură directă cu poziția în Google.
          Denumire bilingvă 20 puncte, material 10, culori 10, dimensiuni 10,
          imagine principală 15, imagine secundară 5, caracteristici 5, preț și
          stoc precizate 10, metadate unice 15. Comparația ignoră diferențele de
          majuscule și spații.
        </p>
      </details>
      <div className="pc-row">
        <input
          type="search"
          placeholder="Caută după denumire sau cod"
          value={q}
          onChange={(e) => {
            search(e.target.value);
            more(20);
          }}
        />
        <select
          aria-label="Filtru SEO"
          value={filter}
          onChange={(e) => {
            choose(e.target.value);
            more(20);
          }}
        >
          <option value="">Toate produsele</option>
          <option value="fix">De verificat</option>
          <option value="dup">Duplicate</option>
        </select>
      </div>
      <p role="status">Rezultate · {filtered.length}</p>
      {filtered.slice(0, n).map(({ p, ro, ru, issues, duplicates, score }) => (
        <article key={p.id} className="pc-block nm-seo">
          <div className="pc-row">
            <strong>
              #{p.id} · {p.title.split("|")[0]}
            </strong>
            <b>{score}/100</b>
            <button onClick={() => edit(p.id)}>Editează produsul</button>
          </div>
          {issues.length > 0 && <p>{issues.join(" · ")}</p>}
          {duplicates.length > 0 && <p>{duplicates.join(" · ")}</p>}
          <details>
            <summary>Previzualizare RO / RU</summary>
            {[ro, ru].map((v, i) => (
              <div key={i} lang={i ? "ru" : "ro"}>
                <a
                  href={shopPath(i ? "ru" : "ro", "p", p)}
                  target="_blank"
                  rel="noopener"
                >
                  {v.title}
                </a>
                <p>{v.description}</p>
                <small>ALT · {v.alt}</small>
              </div>
            ))}
          </details>
        </article>
      ))}
      {n < filtered.length && (
        <button className="green" onClick={() => more(n + 20)}>
          Arată încă 20
        </button>
      )}
    </section>
  );
}
