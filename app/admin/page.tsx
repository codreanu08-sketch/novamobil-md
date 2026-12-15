"use client";
import { useState } from "react";
import { seed } from "../data";

const tabs = [
  ["analytics", "Statistici"],
  ["products", "Produse"],
  ["categories", "Categorii"],
  ["subcategories", "Subcategorii"],
  ["orders", "Comenzi"],
  ["leads", "Mesaje"],
  ["discounts", "Reduceri"],
  ["banners", "Bannere"],
  ["clients", "Clienți"],
  ["settings", "Contacte magazin"],
] as const;
const imageFields = new Set(["image", "detail", "menuImage"]);
const time = (seconds: number) => {
  const n = Math.max(0, Math.round(seconds || 0));
  return n < 60 ? `${n} sec` : `${Math.floor(n / 60)} min ${n % 60} sec`;
};

export default function Admin() {
  const [token, setToken] = useState(""),
    [tab, setTab] = useState("analytics"),
    [data, setData] = useState<any>(),
    [msg, setMsg] = useState("");

  async function send(body = {}) {
    setMsg("Se încarcă…");
    try {
      const response = await fetch("/api/manage", {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMsg(
          response.status === 401
            ? "ADMIN_TOKEN incorect sau neconfigurat."
            : result.error ||
              (response.status === 503
                ? "Configurează Supabase și rulează schema.sql."
                : "Operația nu a reușit; verifică datele și catalogul."),
        );
        return;
      }
      setData(result);
      setMsg("Date actualizate.");
    } catch {
      setMsg("Conexiune indisponibilă.");
    }
  }

  const content = data?.content || seed;
  const rows = content[tab] || [];
  const updateRows = (next: any[]) => {
    setData({ ...data, content: { ...content, [tab]: next } });
    setMsg("Modificări nesalvate");
  };
  const addRow = () => {
    const template = (seed as any)[tab]?.[0];
    if (!template) return;
    const next = {
      ...template,
      id: Math.max(-1, ...rows.map((row: any) => row.id)) + 1,
    };
    if (tab === "categories") next.title = "Categorie nouă|Новая категория";
    if (tab === "subcategories") {
      next.title = "Subcategorie nouă|Новая подкатегория";
      next.category = content.categories[0]?.id ?? 0;
    }
    if (tab === "products") next.title = "Produs nou|Новый товар";
    updateRows([next, ...rows]);
  };

  async function upload(file: File, rowIndex: number, field: string) {
    const form = new FormData();
    form.append("file", file);
    setMsg("Imaginea se încarcă…");
    try {
      const response = await fetch("/api/manage/upload", {
        method: "POST",
        headers: { Authorization: token },
        body: form,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMsg(result.error || "Imaginea nu a putut fi încărcată.");
        return;
      }
      updateRows(
        rows.map((row: any, index: number) =>
          index === rowIndex ? { ...row, [field]: result.url } : row,
        ),
      );
      setMsg("Imagine încărcată. Salvează catalogul pentru publicare.");
    } catch {
      setMsg("Conexiune indisponibilă la încărcarea imaginii.");
    }
  }

  return (
    <main className="wrap admin py-10">
      <a href="/ro">← NovaMobil.md</a>
      <h1>Administrare NovaMobil</h1>
      {!data ? (
        <form
          className="admin-login"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <label>
            Token administrator
            <input
              type="password"
              required
              autoComplete="current-password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          </label>
          <button className="green">Intră în panou</button>
          <button
            type="button"
            onClick={() => {
              setData({ content: seed, orders: [], leads: [], analytics: {} });
              setToken("");
              setTab("products");
            }}
          >
            Explorează demo local
          </button>
          <p>Tokenul este verificat server-side și nu se salvează în browser.</p>
        </form>
      ) : (
        <>
          <div className="admin-tabs" role="tablist" aria-label="Administrare">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? "green" : ""}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
            <button
              onClick={() => {
                setToken("");
                setData(null);
                setMsg("");
              }}
            >
              Ieși
            </button>
          </div>

          {tab === "analytics" && (
            <section className="admin-section">
              <div className="admin-heading">
                <div>
                  <h2>Trafic · ultimele 30 zile</h2>
                  <p>Date anonime, doar pentru vizitatorii care acceptă măsurarea.</p>
                </div>
                <button onClick={() => void send()}>Reîmprospătează</button>
              </div>
              <div className="admin-metrics">
                {[
                  ["Vizitatori unici", data.analytics?.visitors || 0],
                  ["Sesiuni", data.analytics?.sessions || 0],
                  ["Pagini văzute", data.analytics?.pageViews || 0],
                  ["Timp mediu", time(data.analytics?.avgDuration || 0)],
                  ["Mesaje primite", data.leads?.length || 0],
                ].map(([label, value]) => (
                  <article className="admin-metric" key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </article>
                ))}
              </div>
              <h3>Produse cele mai vizualizate</h3>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Produs</th><th>Vizualizări</th><th>Vizitatori</th></tr>
                  </thead>
                  <tbody>
                    {(data.analytics?.products || []).map((stat: any) => {
                      const product = content.products.find((row: any) => row.id === stat.productId);
                      return (
                        <tr key={stat.productId}>
                          <td>{product?.title?.split("|")[0] || `Produs #${stat.productId}`}</td>
                          <td>{stat.views}</td><td>{stat.visitors}</td>
                        </tr>
                      );
                    })}
                    {!data.analytics?.products?.length && (
                      <tr><td colSpan={3}>Încă nu există vizualizări cu acord.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <h3>Vizualizări pe zile</h3>
              <div className="admin-daily">
                {(data.analytics?.daily || []).map((day: any) => {
                  const max = Math.max(1, ...(data.analytics?.daily || []).map((x: any) => x.views));
                  return (
                    <div className="admin-day" key={day.day} title={`${day.day}: ${day.views}`}>
                      <span style={{ height: `${Math.max(3, (day.views / max) * 100)}%` }} />
                      <small>{day.day.slice(5)}</small>
                    </div>
                  );
                })}
                {!data.analytics?.daily?.length && <p>Graficul apare după primele vizite măsurate.</p>}
              </div>
              <p className="admin-note">Timpul este aproximativ și se contorizează numai cât pagina este activă.</p>
            </section>
          )}

          {tab === "leads" && (
            <section className="admin-section">
              <h2>Mesaje de contact · {data.leads?.length || 0}</h2>
              {(data.leads || []).map((lead: any) => (
                <article className="admin-lead" key={lead.id}>
                  <div>
                    <strong>{lead.name}</strong>
                    <p>{lead.phone && <a href={`tel:${lead.phone}`}>{lead.phone}</a>}</p>
                    <p>{lead.email && <a href={`mailto:${lead.email}`}>{lead.email}</a>}</p>
                    <p>{lead.message}</p>
                    <small>{new Date(lead.created_at).toLocaleString("ro-MD")}</small>
                  </div>
                  <select
                    aria-label={`Starea mesajului de la ${lead.name}`}
                    value={lead.status}
                    onChange={(event) => void send({ leadId: lead.id, leadStatus: event.target.value })}
                  >
                    {["Nouă", "Contactată", "Rezolvată", "Spam"].map((status) => <option key={status}>{status}</option>)}
                  </select>
                </article>
              ))}
              {!data.leads?.length && <p>Nu sunt mesaje încă.</p>}
            </section>
          )}

          {(tab === "orders" || tab === "clients") && (
            <section className="admin-section">
              <h2>{tab === "orders" ? "Comenzi" : "Clienți din comenzi"} · {data.orders?.length || 0}</h2>
              {(data.orders || [])
                .filter((row: any, index: number, all: any[]) => tab === "orders" || all.findIndex((other: any) => other.phone === row.phone) === index)
                .map((row: any) => (
                  <article className="admin-lead" key={row.id}>
                    <div>
                      <strong>{row.name}</strong><p>{row.city} · <a href={`tel:${row.phone}`}>{row.phone}</a></p>
                      {tab === "orders" && <p>{JSON.stringify(row.items)}</p>}
                    </div>
                    {tab === "orders" && (
                      <select value={row.status || "Nouă"} onChange={(event) => void send({ id: row.id, status: event.target.value })}>
                        {["Nouă", "Confirmată", "Livrată", "Anulată"].map((status) => <option key={status}>{status}</option>)}
                      </select>
                    )}
                  </article>
                ))}
            </section>
          )}

          {!(tab === "analytics" || tab === "leads" || tab === "orders" || tab === "clients") && (
            <section className="admin-section">
              <div className="admin-heading">
                <div><h2>{tabs.find(([key]) => key === tab)?.[1]}</h2><p>Texte bilingve: Română|Русский.</p></div>
                <div className="flex gap-2">
                  {tab !== "settings" && <button onClick={addRow}>Adaugă</button>}
                  <button className="green" onClick={() => void send({ content })}>Salvează catalogul</button>
                </div>
              </div>
              {rows.map((row: any, rowIndex: number) => (
                <details className="admin-record" key={row.id} open={tab === "products" && rowIndex === 0}>
                  <summary>#{row.id} {row.title?.split("|")[0] || row.phone || `Produs ${row.product ?? ""}`}</summary>
                  <div className="admin-fields">
                    {Object.entries(row).map(([field, value]) => (
                      <label key={field}>
                        {field}
                        {field === "category" && tab === "products" ? (
                          <select value={String(value)} onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, category: Number(event.target.value) } : item))}>
                            {content.categories.map((category: any) => <option key={category.id} value={category.id}>{category.title.split("|")[0]}</option>)}
                          </select>
                        ) : field === "subcategory" && tab === "products" ? (
                          <select value={String(value)} onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, subcategory: Number(event.target.value) } : item))}>
                            {content.subcategories.filter((subcategory: any) => subcategory.category === row.category).map((subcategory: any) => <option key={subcategory.id} value={subcategory.id}>{subcategory.title.split("|")[0]}</option>)}
                          </select>
                        ) : (
                          <input
                            disabled={field === "id"}
                            type={typeof value === "number" ? "number" : "text"}
                            value={String(value ?? "")}
                            onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, [field]: typeof value === "number" ? Number(event.target.value) : event.target.value } : item))}
                          />
                        )}
                        {imageFields.has(field) && typeof value === "string" && (
                          <>
                            <img className="admin-image-preview" src={value} alt={`Previzualizare ${field}`} />
                            <input type="file" accept="image/webp,image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, rowIndex, field); }} />
                          </>
                        )}
                      </label>
                    ))}
                  </div>
                  {tab !== "settings" && <button className="admin-remove" onClick={() => updateRows(rows.filter((_: any, index: number) => index !== rowIndex))}>Elimină din schiță</button>}
                </details>
              ))}
            </section>
          )}
        </>
      )}
      <p role="status" className="admin-status">{msg}</p>
    </main>
  );
}
