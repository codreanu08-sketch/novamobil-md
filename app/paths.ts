type Entry = { id: number; title: string };
export function titleOf(item: Pick<Entry,"title">, lang: string) {
  const [ro, ru] = item.title.split("|");
  return lang === "ru" && ru ? ru : ro;
}
export function shopPath(lang: string, kind: "p" | "c", item: Entry) {
  const name = titleOf(item, lang)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9а-я]+/g, "-")
    .replace(/^-|-$/g, "");
  return "/" + lang + "/" + kind + "/" + item.id + (name ? "-" + encodeURIComponent(name) : "");
}
export const catalogPath = (lang: string) => "/" + lang + "/catalog";
export const siteOrigin = () =>
  new URL(process.env.SITE_URL || "https://novamobil-md.onrender.com");
