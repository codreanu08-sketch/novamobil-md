"use client";
import { useState } from "react";
import { seed } from "../data";
const tabs = {
  products: "Produse",
  categories: "Categorii",
  orders: "Comenzi",
  discounts: "Reduceri",
  banners: "Bannere",
  clients: "Clienți",
  settings: "Contacte",
};
export default function Admin() {
  const [token, T] = useState(""),
    [tab, B] = useState("products"),
    [data, D] = useState<any>(),
    [msg, M] = useState("");
  async function send(body = {}) {
    M("Se încarcă…");
    try {
      const r = await fetch("/api/manage", {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!r.ok) {
        M(
          r.status === 401
            ? "Acces indisponibil sau cheie incorectă."
            : r.status === 400
              ? "Verifică ID-urile, imaginile WebP și categoriile fără produse."
              : "Verifică setările Supabase.",
        );
        return;
      }
      D(await r.json());
      M("Date actualizate.");
    } catch {
      M("Conexiune indisponibilă.");
    }
  }
  const rows = data?.content[tab] || [];
  const update = (next: any[]) => {
    D({ ...data, content: { ...data.content, [tab]: next } });
    M("Modificări nesalvate");
  };
  return (
    <main className="wrap admin py-10">
      <a href="/ro">← NovaMobil.md</a>
      <h2>Administrare</h2>
      {!data ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            type="password"
            required
            value={token}
            placeholder="Cheie administrator"
            onChange={(e) => T(e.target.value)}
          />
          <button>Intră</button>
          <button
            type="button"
            onClick={() => {
              D({ content: seed, orders: [] });
              T("");
            }}
          >
            Explorează demo local
          </button>
        </form>
      ) : (
        <>
          <div className="flex gap-2 flex-wrap">
            {Object.entries(tabs).map(([k, l]) => (
              <button key={k} aria-pressed={tab === k} onClick={() => B(k)}>
                {l}
              </button>
            ))}
            <button
              onClick={() => {
                T("");
                D(null);
                M("");
              }}
            >
              Ieși
            </button>
          </div>
          {tab === "orders" || tab === "clients" ? (
            <>
              <p>Ultimele 500 de comenzi · {data.orders.length}</p>
              {data.orders
                .filter(
                  (x: any, i: number, a: any[]) =>
                    tab === "orders" ||
                    a.findIndex((y) => y.phone === x.phone) === i,
                )
                .map((x: any) => (
                  <div className="p-4 border" key={x.id}>
                    {x.name} · {x.city} · {x.phone}
                    {tab === "orders" && (
                      <>
                        <p>{JSON.stringify(x.items)}</p>
                        <select
                          value={x.status}
                          onChange={(e) =>
                            send({ id: x.id, status: e.target.value })
                          }
                        >
                          {["Nouă", "Confirmată", "Livrată", "Anulată"].map(
                            (v) => (
                              <option key={v}>{v}</option>
                            ),
                          )}
                        </select>
                      </>
                    )}
                  </div>
                ))}
            </>
          ) : (
            <>
              <p>
                Traduceri RO|RU · Variante separate prin ; · Imagini locale
                /nume.webp
              </p>
              <div className="flex gap-3">
                {tab !== "settings" && (
                  <button
                    onClick={() =>
                      update([
                        {
                          ...(rows[0] || { product: 0, percent: 0 }),
                          id: Math.max(-1, ...rows.map((x: any) => x.id)) + 1,
                        },
                        ...rows,
                      ])
                    }
                  >
                    Adaugă
                  </button>
                )}
                <button
                  className="green"
                  onClick={() =>
                    token
                      ? send({ content: data.content })
                      : M("Demo local. Datele rămân până la reîncărcare.")
                  }
                >
                  Salvează catalogul
                </button>
              </div>
              {rows.map((x: any, i: number) => (
                <details className="border p-3" key={x.id}>
                  <summary className="cursor-pointer">
                    #{x.id} {x.title || x.phone || "Produs " + x.product}
                  </summary>
                  <div className="flex flex-wrap gap-3">
                    {Object.entries(x).map(([k, v]) => (
                      <label key={k}>
                        {k}
                        <br />
                        <input
                          disabled={k === "id"}
                          type={typeof v === "number" ? "number" : "text"}
                          value={String(v)}
                          onChange={(e) =>
                            update(
                              rows.map((a: any, j: number) =>
                                j === i
                                  ? {
                                      ...a,
                                      [k]:
                                        typeof v === "number"
                                          ? +e.target.value
                                          : e.target.value,
                                    }
                                  : a,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </div>
                  {tab !== "settings" && (
                    <button
                      onClick={() => update(rows.filter((a: any) => a !== x))}
                    >
                      Elimină din schiță
                    </button>
                  )}
                </details>
              ))}
            </>
          )}
        </>
      )}
      <p role="status" className="sticky bottom-0 bg-white p-3">
        {msg}
      </p>
    </main>
  );
}
