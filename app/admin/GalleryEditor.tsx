import { useState } from "react";
import { extras, maxExtra, type Media } from "../lib/gallery";
import type { items } from "../data";
export default function GalleryEditor({
  product,
  token,
  change,
}: {
  product: (typeof items)[number];
  token: string;
  change: (fn: (items: Media[]) => Media[]) => void;
}) {
  const list = extras(product);
  const [open, toggle] = useState(false);
  const [busy, wait] = useState(false);
  const [msg, status] = useState("");
  async function upload(files: File[], kind: Media["kind"]) {
    if (!files.length || busy) return;
    if (files.length > maxExtra - list.length) {
      status("Mai sunt disponibile " + (maxExtra - list.length) + " locuri.");
      return;
    }
    if (
      files.some(
        (f) =>
          f.size > 8 * 1024 * 1024 ||
          !(
            kind === "video"
              ? ["video/mp4", "video/webm"]
              : ["image/png", "image/jpeg", "image/webp"]
          ).includes(f.type),
      )
    ) {
      status("Verifică tipul și dimensiunea fișierelor. Maximum 8 MB fiecare.");
      return;
    }
    wait(true);
    try {
      for (const [i, file] of files.entries()) {
        status("Încărcare " + (i + 1) + " / " + files.length);
        const form = new FormData();
        form.append("file", file);
        const r = await fetch("/api/manage/upload", {
          method: "POST",
          headers: { Authorization: token },
          body: form,
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok || !body.url)
          throw Error(
            body.error || "Încărcarea a eșuat. Verifică autentificarea.",
          );
        change((old) => [...old, { src: body.url, kind, ro: "", ru: "" }]);
      }
      status("Fișiere încărcate. Salvează catalogul pentru publicare.");
    } catch (e) {
      status(e instanceof Error ? e.message : "Eroare de încărcare.");
    } finally {
      wait(false);
    }
  }
  function move(index: number, d: number) {
    change((old) => {
      const copy = [...old];
      [copy[index], copy[index + d]] = [copy[index + d], copy[index]];
      return copy;
    });
  }
  return (
    <details
      className="gallery-editor"
      onToggle={(e) => toggle(e.currentTarget.open)}
    >
      <summary>
        Galerie foto, video și schițe · {list.length} / {maxExtra}
      </summary>
      {open && (
        <>
          <p>
            Imaginile principale „image” și „detail” rămân primele. Adaugă
            fișiere publice de maximum 8 MB fiecare. Eliminarea din galerie
            păstrează fișierul în stocare.
          </p>
          {!token && <p>Încărcarea este disponibilă după autentificare.</p>}
          <div className="upload-options">
            {(["photo", "diagram", "video"] as const).map((kind, i) => (
              <label key={kind}>
                {["Fotografii", "Schițe dimensionale", "Video MP4 / WebM"][i]}
                <input
                  type="file"
                  accept={
                    i === 2
                      ? "video/mp4,video/webm"
                      : "image/webp,image/png,image/jpeg"
                  }
                  multiple
                  disabled={!token || busy || list.length >= maxExtra}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = "";
                    void upload(files, kind);
                  }}
                />
              </label>
            ))}
          </div>
          <p role="status">{msg}</p>
          {list.map((m, i) => (
            <div key={m.src} className="gallery-entry">
              {m.kind === "video" ? (
                <video src={m.src} preload="none" controls />
              ) : (
                <img
                  src={m.src}
                  alt={m.kind === "diagram" ? "Schiță" : "Fotografie"}
                />
              )}
              {(["ro", "ru"] as const).map((lang) => (
                <label key={lang}>
                  Descriere {lang.toUpperCase()}
                  <input
                    maxLength={150}
                    value={m[lang]}
                    onChange={(e) => {
                      const value = e.target.value;
                      change((old) =>
                        old.map((x) =>
                          x.src === m.src ? { ...x, [lang]: value } : x,
                        ),
                      );
                    }}
                  />
                </label>
              ))}
              <div>
                <button
                  type="button"
                  disabled={busy || !i}
                  onClick={() => move(i, -1)}
                >
                  ↑ Mai sus
                </button>
                <button
                  type="button"
                  disabled={busy || i === list.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓ Mai jos
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    change((old) => old.filter((x) => x.src !== m.src))
                  }
                >
                  Elimină
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </details>
  );
}
