"use client";
import { useState } from "react";
import type { Catalog } from "../data";
type Line = { id: number; qty: number; variant: string };
export default function Quote({
  content,
  client,
  demo,
}: {
  content: Catalog;
  client: string;
  demo: boolean;
}) {
  const [name, set] = useState(client),
    [ru, language] = useState(false),
    [lines, update] = useState<Line[]>([]),
    [delivery, fee] = useState("0"),
    [busy, wait] = useState(false),
    [error, say] = useState("");
  const t = (a: string, b: string) => (ru ? b : a);
  const products = new Map(content.products.map((x) => [x.id, x]));
  const title = (id: number) =>
    products.get(id)?.title.split("|")[+ru] ||
    products.get(id)?.title.split("|")[0] ||
    "";
  const price = (id: number) =>
    Math.round(
      ((products.get(id)?.price || 0) *
        (100 -
          (content.discounts.find((x) => x.product === id)?.percent || 0))) /
        100,
    );
  const total = lines.reduce(
    (n, l) => n + l.qty * price(l.id),
    Number(delivery),
  );
  const money = (x: number) => x.toLocaleString("ro-MD") + " MDL";
  function patch(n: number, v: Partial<Line>) {
    update(lines.map((x, i) => (i === n ? { ...x, ...v } : x)));
  }
  async function generate() {
    wait(true);
    say("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const pdf = await PDFDocument.create();
      const logo = new Image();
      logo.src = "/brand/nova-salvie.webp";
      await logo.decode();
      const date = new Date().toLocaleDateString("ro-MD", {
        timeZone: "Europe/Chisinau",
      });
      const pages = Math.ceil(lines.length / 8);
      for (let n = 0; n < pages; n++) {
        const c = document.createElement("canvas");
        c.width = 1240;
        c.height = 1754;
        const g = c.getContext("2d")!;
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(logo, 72, 18, 270, 180);
        function write(
          v: string,
          x: number,
          y: number,
          size = 26,
          width = 1060,
          bold = false,
          right = false,
          color = "#102e50",
        ) {
          g.fillStyle = color;
          g.font = (bold ? "bold " : "") + size + "px Arial, sans-serif";
          g.textAlign = right ? "right" : "left";
          g.fillText(v, x, y, width);
        }
        write(content.settings[0].phone, 1150, 110, 28, 500, true, true);
        write(
          t("Ofertă comercială", "Коммерческое предложение"),
          90,
          260,
          48,
          1060,
          true,
        );
        write(name, 90, 325, 30, 750, true);
        write(date, 1150, 325, 26, 260, false, true);
        write(t("Produs", "Товар"), 90, 420, 24, 500, true);
        write(t("Buc.", "Шт."), 765, 420, 24, 100, true, true);
        write(t("Preț", "Цена"), 955, 420, 24, 170, true, true);
        write(t("Total", "Сумма"), 1150, 420, 24, 180, true, true);
        lines.slice(n * 8, n * 8 + 8).forEach((l, j) => {
          const y = 488 + 112 * j;
          g.fillStyle = "#dde6ea";
          g.fillRect(90, y - 43, 1060, 2);
          write(title(l.id), 90, y, 28, 600, true);
          write("#" + l.id + "  " + l.variant, 90, y + 38, 22, 610);
          write(String(l.qty), 765, y, 26, 80, false, true);
          write(String(price(l.id)), 955, y, 26, 175, false, true);
          write(String(price(l.id) * l.qty), 1150, y, 26, 180, true, true);
        });
        if (n === pages - 1) {
          write(
            t("Livrare și montaj", "Доставка и сборка") +
              "   " +
              money(Number(delivery)),
            1150,
            1410,
            27,
            1000,
            false,
            true,
          );
          write(
            t("Total", "Итого") + "   " + money(total),
            1150,
            1485,
            44,
            1060,
            true,
            true,
            "#007a53",
          );
        }
        write(
          demo
            ? t("DEMO · Prețuri ilustrative", "ДЕМО · Примерные цены")
            : t(
                "Disponibilitatea și termenul de livrare se confirmă separat.",
                "Наличие и сроки доставки уточняются отдельно.",
              ),
          90,
          1620,
          23,
          900,
        );
        write(n + 1 + " / " + pages, 1150, 1620, 22, 150, false, true);
        const img = await pdf.embedJpg(c.toDataURL("image/jpeg", 0.94));
        pdf
          .addPage([595, 842])
          .drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([new Uint8Array(await pdf.save())], {
          type: "application/pdf",
        }),
      );
      a.download = "NovaMobil-" + Date.now() + ".pdf";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      say("Nu s-a putut genera PDF-ul. Verifică încărcarea siglei.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="admin-section procurement">
      <h2>Ofertă comercială</h2>
      <p>
        Document local cu prețurile din catalogul deschis, după reducerile pe
        produs. Include în servicii doar sumele confirmate. Verifică variantele
        și stocul înainte de trimitere.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
      >
        <label>
          Client
          <input
            required
            maxLength={90}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Limba ofertei
          <select onChange={(e) => language(e.target.value === "RU")}>
            <option>RO</option>
            <option>RU</option>
          </select>
        </label>
        {lines.map((l, i) => (
          <div className="pc-row pc-block" style={{ width: "100%" }} key={i}>
            <label>
              Produs
              <select
                value={l.id}
                onChange={(e) =>
                  patch(i, { id: Number(e.target.value), variant: "" })
                }
              >
                {content.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} {title(p.id)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dimensiune și culoare
              <input
                maxLength={65}
                value={l.variant}
                onChange={(e) => patch(i, { variant: e.target.value })}
              />
            </label>
            <label>
              Bucăți
              <input
                required
                type="number"
                min={1}
                max={9999}
                value={l.qty || ""}
                onChange={(e) => patch(i, { qty: Number(e.target.value) })}
              />
            </label>
            <b>{money(l.qty * price(l.id))}</b>
            <button
              type="button"
              onClick={() => update(lines.filter((_, j) => j !== i))}
            >
              Elimină
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={!content.products.length || lines.length >= 80}
          onClick={() =>
            update([
              ...lines,
              { id: content.products[0].id, qty: 1, variant: "" },
            ])
          }
        >
          Adaugă poziție
        </button>
        <label>
          Livrare și montaj, MDL
          <input
            type="number"
            min={0}
            max={9999999}
            required
            value={delivery}
            onChange={(e) => fee(e.target.value)}
          />
        </label>
        <strong>Total {money(total)}</strong>
        <button className="green" disabled={busy || !lines.length}>
          Descarcă oferta PDF
        </button>
      </form>
      <p role="status">{error}</p>
    </section>
  );
}
