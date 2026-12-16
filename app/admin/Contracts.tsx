"use client";
import { useEffect, useState } from "react";
export default function Contracts({
  id,
  token,
}: {
  id: string;
  token: string;
}) {
  const [files, set] = useState<string[]>([]),
    [message, say] = useState(""),
    [busy, wait] = useState(true);
  const url = "/api/manage/procurement/contracts?supplier=" + id;
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    fetch(url, {
      signal: controller.signal,
      headers: { Authorization: token },
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        set(await r.json());
      })
      .catch(() => say("Lista documentelor nu este disponibilă."))
      .finally(() => wait(false));
    return () => controller.abort();
  }, [url, token]);
  async function processFile(file: File | string) {
    wait(true);
    say("");
    try {
      if (typeof file === "string") {
        const r = await fetch(url + "&file=" + encodeURIComponent(file), {
          headers: { Authorization: token },
          cache: "no-store",
        });
        if (!r.ok) throw Error();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await r.blob());
        a.download = "contract-" + file;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      } else {
        if (file.size > 5242880 || file.type !== "application/pdf")
          throw Error();
        const r = await fetch(url, {
          method: "POST",
          headers: { Authorization: token, "Content-Type": "application/pdf" },
          body: file,
        });
        if (!r.ok) throw Error();
        const result = await r.json();
        set((old) => [result.name, ...old]);
        say("Contract salvat în arhiva privată.");
      }
    } catch {
      say(
        "Operațiunea a eșuat. Verifică documentul PDF (maximum 5 MB) și conexiunea.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details>
      <summary>Contracte PDF · acces privat</summary>
      {token ? (
        <>
          <label>
            Adaugă o versiune PDF (maximum 5 MB)
            <input
              type="file"
              accept="application/pdf"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void processFile(file);
              }}
            />
          </label>
          <p role="status">{message}</p>
          <small>Ultimele 100 de documente după data încărcării</small>
          {files.map((f) => (
            <button
              type="button"
              className="pc-alt"
              disabled={busy}
              key={f}
              onClick={() => void processFile(f)}
            >
              Descarcă PDF ·{" "}
              {new Date(Number(f.split("-")[0])).toLocaleString("ro-MD")}
            </button>
          ))}
        </>
      ) : (
        <p>Arhiva este disponibilă doar după autentificare.</p>
      )}
    </details>
  );
}
