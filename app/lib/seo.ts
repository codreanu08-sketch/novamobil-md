import type { Catalog } from "../data";
import { features } from "./features";
import { extras } from "./gallery";
import { titleOf } from "../paths";
type Product = Catalog["products"][number];
const norm = (v: string) =>
  v.toLowerCase().normalize("NFKC").replace(/\s+/g, " ").trim();
function value(v: string, lang: string) {
  return titleOf({ title: v || "" }, lang).trim();
}
function join(v: string, lang: string) {
  return (v || "")
    .split(";")
    .map((x) => value(x, lang))
    .filter(Boolean)
    .slice(0, 3)
    .join(", ");
}
export function productSeo(p: Product, lang: string) {
  const ru = lang === "ru",
    name = value(p.title, lang),
    size = join(p.sizes, lang),
    material = join(p.material, lang),
    color = join(p.colors, lang);
  const unit = ru ? " см" : " cm";
  const sizeLabel = size && !/(?:cm|см)$/i.test(size) ? size + unit : size;
  const stem = [name, material, sizeLabel]
    .filter(Boolean)
    .reduce(
      (a, b) =>
        !a
          ? b
          : a.length + b.length <= 55 && !norm(a).includes(norm(b))
            ? a + " · " + b
            : a,
      "",
    );
  const title = stem + " · NovaMobil.md";
  const description = [
    name + ".",
    sizeLabel && (ru ? "Размеры " : "Dimensiuni ") + sizeLabel + ".",
    material && (ru ? "Материал — " : "Material — ") + material + ".",
    color && (ru ? "Цвет — " : "Culori — ") + color + ".",
    ru
      ? "Уточните условия доставки и сборки в Молдове."
      : "Verifică livrarea și montajul în Moldova.",
  ]
    .filter(Boolean)
    .join(" ");
  return {
    title,
    description:
      description.length > 165
        ? description.slice(0, 161).replace(/\s+\S*$/, "") + "…"
        : description,
    alt: [name, material].filter(Boolean).join(" · "),
  };
}
export function auditProducts(items: Product[]) {
  const groups = new Map<string, number[]>();
  const rows = items.map((p) => {
    const ro = productSeo(p, "ro"),
      ru = productSeo(p, "ru");
    const pairs = [
      ["titlu RO", ro.title],
      ["titlu RU", ru.title],
      ["descriere RO", ro.description],
      ["descriere RU", ru.description],
    ];
    const keys = pairs.map(([label, v]) => {
      const k = label + "|" + norm(v);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(p.id);
      return [k, label];
    });
    return { p, ro, ru, keys };
  });
  return rows
    .map(({ p, ro, ru, keys }) => {
      const duplicates = keys
        .filter(([k]) => groups.get(k)!.length > 1)
        .map(([k, label]) => {
          const ids = groups.get(k)!;
          return (
            label +
            " (#" +
            ids
              .slice(0, 4)
              .filter((n) => n !== p.id)
              .join(", #") +
            (ids.length > 4 ? "…" : "") +
            ")"
          );
        });
      const issues: string[] = [];
      let score = 100;
      function check(ok: unknown, n: number, msg: string) {
        if (!ok) {
          issues.push(msg);
          score -= n;
        }
      }
      const bilingual = (s: string) =>
        (s || "")
          .split(";")
          .every((x) => x.split("|").filter((y) => y.trim()).length === 2);
      check(bilingual(p.title), 20, "Denumire RO/RU");
      check(bilingual(p.material), 10, "Material RO/RU");
      check(bilingual(p.colors), 10, "Culori RO/RU");
      check(p.sizes?.trim(), 10, "Dimensiuni");
      check(p.image, 15, "Imagine principală");
      check(
        (p.detail && p.detail !== p.image) ||
          extras(p).some((x) => x.kind !== "video" && x.src !== p.image),
        5,
        "Fotografie suplimentară sau schiță",
      );
      check(features(p).length, 5, "Caracteristici tehnice");
      check(p.price > 0 && p.stockCount >= 0, 10, "Preț sau stoc de confirmat");
      check(!duplicates.length, 15, "Metadate duplicate");
      return { p, ro, ru, duplicates, issues, score };
    })
    .sort((a, b) => a.score - b.score || a.p.id - b.p.id);
}
