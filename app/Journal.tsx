import { stories, blogPath, cityPath, served } from "./lib/journal";
import { shopPath, titleOf } from "./paths";
import { companyPath } from "./company";
import { estimate, type Zone } from "./lib/delivery";
import type { Catalog } from "./data";
type Category = Catalog["categories"][number];
export function StoryLinks({
  lang,
  category,
}: {
  lang: string;
  category?: Category;
}) {
  const list = stories
    .map((a, i) => ({ ...a, i }))
    .filter(
      (a) =>
        !category ||
        a.categories.includes(titleOf(category, "ro").toLowerCase()),
    );
  if (!list.length) return null;
  return (
    <section className="nm-reading">
      <h2>
        <a href={blogPath(lang)}>
          {lang === "ru"
            ? "Как выбрать мебель"
            : "Ghiduri pentru alegerea mobilei"}
        </a>
      </h2>
      {list.map((a) => (
        <a className="nm-story-link" key={a.i} href={blogPath(lang, a.i)}>
          {titleOf(a, lang)} <span>→</span>
        </a>
      ))}
    </section>
  );
}
export function Routes({ lang, zones }: { lang: string; zones?: Zone[] }) {
  const list = served(zones);
  return list.length ? (
    <section className="nm-reading">
      <h2>
        {lang === "ru"
          ? "Доставка по населённым пунктам"
          : "Livrare după localitate"}
      </h2>
      {list.map((z) => (
        <a className="nm-story-link" key={z.ro} href={cityPath(lang, z)}>
          {lang === "ru" ? z.ru : z.ro} →
        </a>
      ))}
    </section>
  ) : null;
}
export default function Journal({
  lang,
  story,
  zone,
  cats,
}: {
  lang: string;
  story: number;
  zone?: Zone;
  cats: Category[];
}) {
  const ru = lang === "ru",
    t = (a: string) => titleOf({ title: a }, lang),
    item = stories[story];
  const fee = (v: number | null) =>
    v === null ? t("De confirmat|Уточняется") : v + " MDL";
  return (
    <article className="nm-journal">
      <a href={"/" + lang}>{t("Acasă|Главная")}</a> /{" "}
      {zone ? (
        <a href={companyPath("delivery", lang)}>
          {t("Livrare și montaj|Доставка и сборка")}
        </a>
      ) : (
        <a href={blogPath(lang)}>Blog</a>
      )}
      {zone ? (
        <>
          <h1>
            {ru
              ? "Доставка мебели — " + zone.ru
              : "Livrare mobilă în " + zone.ro}
          </h1>
          <p>
            {t("Transport|Доставка")} · {fee(zone.delivery)}
          </p>
          <p>
            {t("Urcare pe scări, per etaj|Подъём по лестнице за этаж")} ·{" "}
            {fee(zone.stairs)}
          </p>
          <p>
            {t("Urcare cu liftul|Подъём на лифте")} · {fee(zone.lift)}
          </p>
          <p>
            {t("Montaj|Сборка")} · {fee(zone.assembly)}
          </p>
          <h2>{t("Exemplu de calcul|Пример расчёта")}</h2>
          <p>
            {t(
              "Transport, urcare fără lift la etajul 2 și montaj|Доставка, подъём на два этажа без лифта и сборка",
            )}{" "}
            ·{" "}
            {fee(
              estimate([zone], {
                city: zone.ro,
                floor: 2,
                lift: false,
                assembly: true,
              }).total,
            )}
          </p>
          <a href={companyPath("contacts", lang)}>
            {t(
              "Confirmă costul și data livrării|Уточнить цену и дату доставки",
            )}
          </a>
        </>
      ) : item ? (
        <>
          <h1>{t(item.title)}</h1>
          <p>{t(item.lead)}</p>
          {item.rows.map(([h, p]) => (
            <section key={h}>
              <h2>{t(h)}</h2>
              <p>{t(p)}</p>
            </section>
          ))}
          {cats
            .filter((c) =>
              item.categories.includes(titleOf(c, "ro").toLowerCase()),
            )
            .map((c) => (
              <a
                className="nm-story-link"
                href={shopPath(lang, "c", c)}
                key={c.id}
              >
                {titleOf(c, lang)} →
              </a>
            ))}
          <a className="nm-story-link" href={companyPath("delivery", lang)}>
            {t("Livrare și montaj|Доставка и сборка")} →
          </a>
        </>
      ) : (
        <>
          <h1>{t("Blog · Cum alegi mobila|Блог · Как выбрать мебель")}</h1>
          {stories.map((v, i) => (
            <section key={i}>
              <h2>
                <a href={blogPath(lang, i)}>{t(v.title)} →</a>
              </h2>
              <p>{t(v.lead)}</p>
            </section>
          ))}
        </>
      )}
    </article>
  );
}
