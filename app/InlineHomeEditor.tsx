"use client";
import { useState } from "react";
import type { Catalog } from "./data";

type EditorData = Catalog;

export default function InlineHomeEditor({ initial }: { initial: EditorData }) {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState("");
  const [content, setContent] = useState<EditorData>(initial);
  const [authorized, setAuthorized] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(body: object) {
    const response = await fetch("/api/manage", {
      method: "POST",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Cerere respinsă (${response.status}).`);
    return result;
  }

  async function enter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("Se verifică accesul…");
    try {
      const result = await send({});
      setContent(result.content);
      setAuthorized(true);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Accesul nu a reușit.");
    } finally {
      setBusy(false);
    }
  }

  function updateBanner(index: number, patch: Record<string, unknown>) {
    setContent((current) => ({
      ...current,
      banners: current.banners.map((banner, i) =>
        i === index ? { ...banner, ...patch } : banner,
      ),
    }));
    setMessage("Modificări nesalvate");
  }

  function moveBanner(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= content.banners.length) return;
    const banners = [...content.banners];
    [banners[index], banners[target]] = [banners[target], banners[index]];
    setContent({ ...content, banners });
    setMessage("Modificări nesalvate");
  }

  function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= content.categories.length) return;
    const categories = [...content.categories];
    [categories[index], categories[target]] = [categories[target], categories[index]];
    setContent({ ...content, categories });
    setMessage("Modificări nesalvate");
  }

  async function upload(file: File, categoryIndex: number) {
    const form = new FormData();
    form.append("file", file);
    setBusy(true);
    setMessage("Imaginea se încarcă…");
    try {
      const response = await fetch("/api/manage/upload", {
        method: "POST",
        headers: { Authorization: token },
        body: form,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Încărcarea nu a reușit.");
      setContent((current) => ({
        ...current,
        categories: current.categories.map((category, i) =>
          i === categoryIndex ? { ...category, menuImage: result.url } : category,
        ),
      }));
      setMessage("Imagine încărcată; salvează pentru publicare.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Încărcarea nu a reușit.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    setMessage("Se salvează…");
    try {
      const result = await send({ content });
      setContent(result.content);
      setMessage("Salvat. Pagina se reîncarcă…");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Salvarea nu a reușit.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className="home-editor-launch" onClick={() => setOpen(true)}>
        Editează prima pagină
      </button>
      {open && (
        <div className="home-editor-shade" onClick={() => setOpen(false)}>
          <section
            className="home-editor"
            role="dialog"
            aria-modal="true"
            aria-label="Editare pagină principală"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="home-editor-header">
              <div>
                <small>NovaMobil · editor vizual</small>
                <h2>Pagina principală</h2>
              </div>
              <button aria-label="Închide" onClick={() => setOpen(false)}>×</button>
            </header>
            {!authorized ? (
              <form className="home-editor-login" onSubmit={enter}>
                <p>Introdu tokenul de administrator pentru a modifica pagina.</p>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="ADMIN_TOKEN"
                  required
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                />
                <button className="green" disabled={busy}>Intră în editor</button>
                <p role="status">{message}</p>
              </form>
            ) : (
              <>
                <p className="home-editor-help">Modifică și reordonează; nimic nu se publică până nu apeși Salvează.</p>
                <details open>
                  <summary>Caruselul principal · {content.banners.length} bannere</summary>
                  {content.banners.map((banner, index) => (
                    <article className="home-editor-card" key={banner.id}>
                      <div className="home-editor-card-head">
                        <strong>Banner {index + 1}</strong>
                        <div>
                          <button type="button" disabled={index === 0} onClick={() => moveBanner(index, -1)}>↑</button>
                          <button type="button" disabled={index === content.banners.length - 1} onClick={() => moveBanner(index, 1)}>↓</button>
                          {content.banners.length > 1 && (
                            <button
                              type="button"
                              aria-label="Șterge bannerul"
                              onClick={() => setContent({ ...content, banners: content.banners.filter((_, i) => i !== index) })}
                            >×</button>
                          )}
                        </div>
                      </div>
                      <label>Titlu RO|RU
                        <input value={banner.title} onChange={(event) => updateBanner(index, { title: event.target.value })} />
                      </label>
                      <label>Produsul bannerului
                        <select value={banner.product} onChange={(event) => updateBanner(index, { product: Number(event.target.value) })}>
                          {content.products.map((product) => (
                            <option key={product.id} value={product.id}>{product.title.split("|")[0]}</option>
                          ))}
                        </select>
                      </label>
                    </article>
                  ))}
                  <button
                    type="button"
                    onClick={() => setContent({
                      ...content,
                      banners: [...content.banners, {
                        id: Math.max(-1, ...content.banners.map((banner) => banner.id)) + 1,
                        title: "Titlu nou|Новый заголовок",
                        product: content.products[0]?.id ?? 0,
                      }],
                    })}
                  >+ Adaugă banner</button>
                </details>

                <details>
                  <summary>Categorii și ordine · {content.categories.length}</summary>
                  {content.categories.map((category, index) => (
                    <article className="home-editor-card" key={category.id}>
                      <div className="home-editor-card-head">
                        <strong>{index + 1}. {category.title.split("|")[0]}</strong>
                        <div>
                          <button type="button" disabled={index === 0} onClick={() => moveCategory(index, -1)}>↑</button>
                          <button type="button" disabled={index === content.categories.length - 1} onClick={() => moveCategory(index, 1)}>↓</button>
                        </div>
                      </div>
                      <label>Titlu RO|RU
                        <input
                          value={category.title}
                          onChange={(event) => setContent((current) => ({
                            ...current,
                            categories: current.categories.map((item, i) => i === index ? { ...item, title: event.target.value } : item),
                          }))}
                        />
                      </label>
                      <label>Imagine meniu
                        <input value={category.menuImage} onChange={(event) => setContent((current) => ({
                          ...current,
                          categories: current.categories.map((item, i) => i === index ? { ...item, menuImage: event.target.value } : item),
                        }))} />
                        <input type="file" accept="image/webp,image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, index); }} />
                      </label>
                      <img className="home-editor-image" src={category.menuImage} alt="Previzualizare categorie" />
                    </article>
                  ))}
                </details>
                <footer className="home-editor-footer">
                  <p role="status">{message}</p>
                  <button className="green" disabled={busy} onClick={() => void save()}>
                    {busy ? "Se lucrează…" : "Salvează pagina"}
                  </button>
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
