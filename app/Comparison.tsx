"use client";
import { useState, useRef } from "react";
import { Heart, Link2, Plus, X } from "lucide-react";
import type { items } from "./data";
import { features, featureOptions } from "./lib/features";
type Product = (typeof items)[number];
type Props = {
  all: Product[];
  products: Product[];
  fav: number[];
  t: (v: string) => string;
  money: (n: number) => string;
  price: (a: Product) => number;
  category: (a: Product) => string;
  clean: (s: string) => string;
  open: (id: number) => void;
  choose: (a: Product) => void;
  toggle: (id: number) => void;
  like: (id: number) => void;
  lang: string;
  offline: boolean;
};
export default function Comparison({
  all,
  products,
  fav,
  t,
  money,
  price,
  category,
  clean,
  open,
  choose,
  toggle,
  like,
  lang,
  offline,
}: Props) {
  const [diff, only] = useState(false);
  const [q, search] = useState("");
  const [share, message] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const ids = new Set(products.map((p) => p.id));
  const words = clean(q).split(/\s+/).filter(Boolean);
  const matches = words.length
    ? all
        .filter((p) => {
          if (ids.has(p.id)) return false;
          const text = clean(
            [p.title, category(p), p.material, p.colors, p.sizes].join(" "),
          );
          return words.every((w) => text.includes(w));
        })
        .sort(
          (a, b) =>
            Number(b.category === products[0]?.category) -
            Number(a.category === products[0]?.category),
        )
        .slice(0, 6)
    : [];
  const multi = products.length > 1;
  const minimum = Math.min(...products.map(price));
  const pricesDiffer = multi && products.some((p) => price(p) !== minimum);
  const rows: { name: string; read: (p: Product) => string }[] = [
    { name: t("Categorie|Категория"), read: (p) => t(category(p)) },
    {
      name: t("Dimensiuni|Размеры"),
      read: (p) =>
        p.sizes
          .split(";")
          .sort()
          .map((s) => s + " cm")
          .join("\n"),
    },
    { name: t("Material|Материал"), read: (p) => t(p.material) },
    {
      name: t("Culori|Цвета"),
      read: (p) => p.colors.split(";").map(t).sort().join(", "),
    },
    {
      name: t("Stoc|Наличие"),
      read: (p) =>
        p.stockCount < 0 ? t(p.stock) : p.stockCount + " " + t("buc.|шт."),
    },
    ...Array.from(featureOptions(products).keys(), (name) => ({
      name: t(name),
      read: (p: Product) => {
        const f = features(p).find((x) => x.name === name);
        return f ? t(f.value) : "—";
      },
    })),
  ];
  const lines = rows.map((r) => {
    const values = products.map(r.read);
    return { ...r, values, different: new Set(values).size > 1 };
  });
  const visible = lines.filter((r) => !multi || !diff || r.different);
  function change(id: number) {
    toggle(id);
    search("");
    message("");
    if (!ids.has(id))
      requestAnimationFrame(() => scroll.current?.scrollTo({ left: 0 }));
  }
  async function copy() {
    const url = location.origin + "/" + lang + "?compare=" + [...ids].join(",");
    try {
      await navigator.clipboard.writeText(url);
      message(t("Link copiat|Ссылка скопирована"));
    } catch {
      message(url);
    }
  }
  return (
    <div className="compare-body">
      <div className="compare-controls">
        <input
          type="search"
          aria-label={t(
            "Adaugă produs la comparație|Добавить товар к сравнению",
          )}
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder={t(
            "Caută un produs de adăugat|Найти товар для сравнения",
          )}
        />
        {multi && (
          <label>
            <input
              type="checkbox"
              checked={diff}
              onChange={(e) => only(e.target.checked)}
            />
            {t("Doar diferențele|Только отличия")}
          </label>
        )}
        {!offline && products.length > 0 && products.length <= 30 && (
          <button onClick={copy}>
            <Link2 size={17} />
            {t("Copiază linkul|Скопировать ссылку")}
          </button>
        )}
      </div>
      {share &&
        (share.startsWith("http") ? (
          <input
            aria-label="Link"
            value={share}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        ) : (
          <small role="status">{share}</small>
        ))}
      {!!words.length && (
        <div className="compare-results">
          {matches.map((p) => (
            <button key={p.id} onClick={() => change(p.id)}>
              <img src={p.image} alt="" />
              <span>
                {t(p.title)} · {money(price(p))}
              </span>
              <Plus size={18} />
            </button>
          ))}
          {!matches.length && (
            <p>{t("Niciun alt produs găsit.|Других товаров не найдено.")}</p>
          )}
        </div>
      )}
      {!multi && (
        <p>
          {products.length
            ? t(
                "Adaugă încă un model pentru a vedea diferențele.|Добавьте ещё одну модель для сравнения.",
              )
            : t(
                "Caută produse mai sus sau folosește butonul Compară din catalog.|Найдите товары выше или нажмите «Сравнить» в каталоге.",
              )}
        </p>
      )}
      {products.length > 0 && (
        <>
          <div className="compare-scroll" ref={scroll} tabIndex={0}>
            <table aria-label={t("Comparație produse|Сравнение товаров")}>
              <thead>
                <tr>
                  <th scope="col">
                    {t("Produse|Товары")} ({products.length})
                  </th>
                  {products.map((p) => (
                    <th key={p.id} scope="col">
                      <div className="compare-actions">
                        <button
                          aria-label={
                            t("Favorite|Избранное") + " " + t(p.title)
                          }
                          aria-pressed={fav.includes(p.id)}
                          onClick={() => like(p.id)}
                        >
                          <Heart
                            size={17}
                            fill={fav.includes(p.id) ? "currentColor" : "none"}
                          />
                        </button>
                        <button
                          aria-label={t("Elimină|Убрать") + " " + t(p.title)}
                          onClick={() => change(p.id)}
                        >
                          <X size={17} />
                        </button>
                      </div>
                      <button
                        className="compare-open"
                        onClick={() => open(p.id)}
                      >
                        <img src={p.image} alt="" />
                        {t(p.title)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="compare-price">
                  <th scope="row">{t("Preț|Цена")}</th>
                  {products.map((p) => (
                    <td key={p.id}>
                      <b>{money(price(p))}</b>
                      {pricesDiffer && (
                        <small>
                          {price(p) === minimum
                            ? t("Cel mai mic|Минимальная")
                            : "+" + money(price(p) - minimum)}
                        </small>
                      )}
                    </td>
                  ))}
                </tr>
                {visible.map(({ name, values, different }, i) => (
                  <tr key={i} data-different={different}>
                    <th scope="row">{name}</th>
                    {values.map((value, j) => (
                      <td key={products[j].id}>{value}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row">{t("Variantă|Вариант")}</th>
                  {products.map((p) => (
                    <td key={p.id}>
                      <button
                        className="green"
                        disabled={p.stockCount === 0}
                        onClick={() => choose(p)}
                      >
                        {p.stockCount === 0
                          ? t("Indisponibil|Нет в наличии")
                          : t("Alege|Выбрать")}
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          {multi && diff && !visible.length && (
            <p>
              {t(
                "Caracteristicile completate sunt identice.|Указанные характеристики совпадают.",
              )}
            </p>
          )}
          {multi && (
            <small>
              {t(
                "Verde indică diferențele. „—” înseamnă informație lipsă.|Зелёным отмечены отличия. «—» означает, что данных нет.",
              )}
            </small>
          )}
        </>
      )}
    </div>
  );
}
