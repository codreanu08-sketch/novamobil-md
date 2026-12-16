export type Media = {
  kind: "photo" | "diagram" | "video";
  src: string;
  ro: string;
  ru: string;
};
export const maxExtra = 18;
export function extras(p: unknown): Media[] {
  const list = (p as { gallery?: Media[] })?.gallery;
  return Array.isArray(list) ? list : [];
}
export function frames(p: { image: string; detail: string }): Media[] {
  const photo = (src: string, ro: string, ru: string): Media => ({
    kind: "photo",
    src,
    ro,
    ru,
  });
  return [
    photo(p.image, "Imagine principală", "Главное фото"),
    photo(p.detail, "Detaliu", "Деталь"),
    ...extras(p),
  ].filter(
    (x, i, arr) => !!x.src && arr.findIndex((a) => a.src === x.src) === i,
  );
}
export function validGallery(
  p: { image: string; detail: string },
  valid: (s: string) => boolean,
) {
  const list = (p as { gallery?: Media[] }).gallery;
  if (list === undefined) return true;
  const seen = new Set([p.image, p.detail]);
  return (
    Array.isArray(list) &&
    list.length <= maxExtra &&
    list.every((m) => {
      if (
        !m ||
        !["diagram", "video", "photo"].includes(m.kind) ||
        typeof m.src !== "string" ||
        !m.src ||
        seen.has(m.src) ||
        !valid(m.src)
      )
        return false;
      seen.add(m.src);
      return (
        (m.kind === "video" ? /\.(mp4|webm)$/i : /\.(webp|jpe?g|png)$/i).test(
          m.src,
        ) && [m.ro, m.ru].every((s) => typeof s === "string" && s.length <= 150)
      );
    })
  );
}
