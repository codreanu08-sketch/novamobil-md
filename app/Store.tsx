"use client";
import { useState as state, useEffect } from "react";
import {
  Eye,
  Home,
  BadgePercent,
  Ruler,
  ArrowUpRight,
  Search,
  Heart,
  ChartNoAxesColumn,
  ShoppingBag,
  Menu,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Truck,
  Phone,
  Plus,
  Minus,
  Maximize2,
  Languages,
  SlidersHorizontal,
} from "lucide-react";

import { Catalog, items } from "./data";
import Analytics from "./Analytics";
import ContactForm from "./ContactForm";
import CheckoutForm from "./CheckoutForm";
import { shopPath } from "./paths";
type P = (typeof items)[number];
type Line = { id: number; size: string; color: string; n: number };
const empty = {
  fav: [] as number[],
  cmp: [] as number[],
  recent: [] as number[],
  bag: [] as Line[],
};
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export default function Store({
  data,
  initial,
  product,
  category,
  offline = false,
}: {
  data: Catalog;
  initial: string;
  product: number | null;
  category?: number;
  offline?: boolean;
}) {
  const {
    products: all,
    categories: cats,
    subcategories: subs,
    banners,
    discounts,
    settings: [contact],
  } = data;
  const byId = new Map(all.map((a) => [a.id, a]));
  const [selectedCategory, changeCategory] = state(category);
  const current = cats.find((c) => c.id === selectedCategory);
  const categoryIds = current
    ? all.filter((a) => a.category === current.id).map((a) => a.id)
    : [];
  const [lang, language] = state(initial),
    [id, select] = state(product),
    [panel, show] = state(""),
    [search, query] = state(""),
    [filter, set] = state<number[]>(categoryIds),
    [page, slide] = state(0),
    [prefs, save] = state(empty),
    [ready, start] = state(false),
    [size, S] = state(0),
    [color, C] = state(0),
    [pic, I] = state(0),
    [km, K] = state(""),
    [sort, order] = state(""),
    [note, N] = state("");
  const ru = lang === "ru",
    t = (v: string) => v.split("|")[+ru] || v.split("|")[0],
    p = all.find((a) => a.id === id),
    get = (n: number) => byId.get(n)!,
    banner = banners[page],
    hero = banner && get(banner.product),
    money = (n: number) => n.toLocaleString("fr-FR") + " MDL",
    price = (a: P) =>
      Math.round(
        (a.price *
          (100 - (discounts.find((x) => x.product === a.id)?.percent || 0))) /
          100,
      );
  const { fav, cmp, recent, bag } = prefs;
  const ceiling = Math.max(1, ...all.map(price));
  const blank = { max: ceiling, min: 0, sizes: "", material: "", colors: "" };
  const [limits, limit] = state(blank),
    [peek, preview] = state(0);
  const sample = get(peek);
  const colors: Record<string, string> = {
    Verde: "#77794e",
    Bej: "#d6bda6",
    Ivoriu: "#f5f2e8",
    Natural: "#c79b71",
    Nuc: "#72452f",
  };
  const roomNames = [
    "Living|Гостиная",
    "Dormitor|Спальня",
    "Sufragerie|Столовая",
    "Copii|Детская",
    "Oficiu|Кабинет",
  ];
  const rooms = [[0, 7], [4, 1, 2, 3], [5, 6], [8], [9]];
  function leaveDetail() {
    if (!p && !current) return;
    if (!offline) history.pushState(null, "", "/" + lang);
    changeCategory(undefined);
    go(null, lang, false);
    set([]);
  }
  function jump(anchor: string) {
    leaveDetail();
    clear();
    requestAnimationFrame(() =>
      document.getElementById(anchor)?.scrollIntoView(),
    );
  }
  const every = all.map((x) => x.id);
  const categoryActive = (categoryId: number) =>
    filter.length > 0 &&
    filter.every((productId) => byId.get(productId)?.category === categoryId);
  function group(ids: number[]) {
    list(all.filter((x) => ids.includes(x.category)).map((x) => x.id));
  }
  const facets = ["sizes", "material", "colors"] as const;
  const active =
    limits.min > 0 || limits.max < ceiling || facets.some((k) => limits[k]);
  function apply(change: Partial<typeof blank>) {
    limit({ ...limits, ...change });
    if (!filter.length) set(every);
  }
  function reset() {
    set(categoryIds);
    order("");
    limit(blank);
  }
  function swatches(a: P) {
    return (
      <div className="dots">
        {a.colors.split(";").map((x, i) => (
          <button
            key={x}
            title={t(x)}
            aria-label={t(x)}
            style={{ backgroundColor: colors[x.split("|")[0]] || "#bac2c9" }}
            onClick={() => {
              go(a.id);
              C(i);
            }}
          />
        ))}
      </div>
    );
  }
  const promo = (idx: number, caption: string) => {
    let a = get(idx);
    return a ? (
      <button className="promo" onClick={() => go(a.id)}>
        <img src={a.image} alt="" />
        <div>
          <small>{t(caption)}</small>
          <strong>{t(a.title)}</strong>
          {money(price(a))}
        </div>
        <ArrowUpRight />
      </button>
    ) : null;
  };

  const link = (n: number | null, l = lang) =>
    offline
      ? "#" + l + (n === null ? "" : "/p/" + n)
      : n === null
        ? "/" + l
        : shopPath(l, "p", get(n));
  function clear() {
    show("");
    query("");
    N("");
  }
  function go(n: number | null, l = lang, push = true) {
    if (push && !offline) {
      window.location.assign(
        current && n === null && l !== lang
          ? shopPath(l, "c", current)
          : link(n, l),
      );
      return;
    }
    if (push) history.pushState(null, "", link(n, l));
    language(l);
    select(n);
    clear();
    S(0);
    C(0);
    I(0);
    K("");
    reset();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    try {
      const obj = JSON.parse(localStorage.nova3 || "{}");
      save({
        ...empty,
        ...obj,
        bag: (obj.bag || []).filter((x: Line) => get(x.id)),
      });
    } catch {}
    start(true);
    const recoveryId = !offline
      ? new URLSearchParams(location.search).get("recover")
      : null;
    if (recoveryId) {
      fetch(`/api/abandoned-cart?id=${encodeURIComponent(recoveryId)}`)
        .then((response) => (response.ok ? response.json() : null))
        .then((result) => {
          if (!result?.items?.length) return;
          localStorage.setItem("nova-cart-id", recoveryId);
          save((current) => ({
            ...current,
            bag: result.items.map((line: any) => ({
              id: line.id,
              size: line.size,
              color: line.color,
              n: line.quantity,
            })),
          }));
          show("bag");
          history.replaceState(null, "", location.pathname);
        })
        .catch(() => {});
    }
    function back() {
      if (!offline) {
        window.location.reload();
        return;
      }
      const [, l, , n] = (
        offline ? "/" + location.hash.slice(1) : location.pathname
      ).split("/");
      go(n && get(+n) ? +n : null, l || initial, false);
    }
    if (offline && location.hash) back();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") clear();
    };
    window.addEventListener("popstate", back);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.nova3 = JSON.stringify(prefs);
      } catch {}
  }, [prefs, ready]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      (p
        ? t(p.title)
        : current
          ? t(current.title)
          : t("Mobilă în Moldova|Мебель в Молдове")) + " · NovaMobil.md";
    if (p && ready)
      save((v) => ({
        ...v,
        recent: [p.id, ...v.recent.filter((n) => n !== p.id)].slice(0, 8),
      }));
  }, [id, lang, ready, current]);
  function toggle(k: "fav" | "cmp", n: number) {
    const a = prefs[k];
    save({
      ...prefs,
      [k]: a.includes(n) ? a.filter((x) => x !== n) : [n, ...a],
    });
  }
  function add(a: P, s = 0, c = 0) {
    const line = {
        id: a.id,
        size: a.sizes.split(";")[s],
        color: a.colors.split(";")[c],
        n: 1,
      },
      old = bag.find(
        (x) => x.id === a.id && x.size === line.size && x.color === line.color,
      );
    save({
      ...prefs,
      bag: old
        ? bag.map((x) => (x === old ? { ...x, n: x.n + 1 } : x))
        : [...bag, line],
    });
    N("");
    show("bag");
  }
  const offers = all.filter((a) => price(a) < a.price);
  const clean = (v: string) =>
    normalize(v)
      .replace(/(\d)\s*[x×х]\s*/g, "$1x")
      .replace(/\b(divan|sofa)\b/g, "canapea")
      .replace(/canapele/g, "canapea")
      .replace(/paturi/g, "pat")
      .replace(/dulapuri/g, "dulap")
      .replace(/saltele/g, "saltea");
  const term = clean(search);
  const budget =
    /(?:pana la|до|sub|max(?:im)?)\s*(\d[\d ]*)\s*(?:mdl|lei|леи|лей)?/i.exec(
      term,
    );
  const words = term
    .replace(budget?.[0] || "", "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const matches = term
    ? all.filter((a) => {
        if (budget && price(a) > Number(budget[1].replace(/ /g, "")))
          return false;
        const haystack = clean(
          [
            a.title,
            cats.find((c) => c.id === a.category)?.title,
            a.material,
            a.colors,
            a.sizes,
          ].join(" "),
        );
        return words.every((w) => haystack.includes(w));
      })
    : [];
  function list(ids: number[]) {
    leaveDetail();
    clear();
    limit(blank);
    order("");
    set(ids);
    requestAnimationFrame(() =>
      document.getElementById("results")?.scrollIntoView(),
    );
  }
  const actions = [
    ["fav", "Favorite|Избранное", Heart, fav.length],
    ["cmp", "Compară|Сравнить", ChartNoAxesColumn, cmp.length],
    ["bag", "Coș|Корзина", ShoppingBag, bag.reduce((s, x) => s + x.n, 0)],
  ] as const;

  function tools(a: P) {
    return (
      <div className="tools">
        {actions.slice(0, 2).map(
          ([k, l, Icon]) =>
            k !== "bag" && (
              <button
                key={k}
                aria-label={t(l)}
                aria-pressed={prefs[k].includes(a.id)}
                onClick={() => toggle(k, a.id)}
              >
                <Icon />
              </button>
            ),
        )}
      </div>
    );
  }
  function cards(arr: P[]) {
    return (
      <div className="cards">
        {arr.map((a) => (
          <div className="card" key={a.id}>
            <div className="photo">
              <a
                href={link(a.id)}
                onClick={(e) => {
                  e.preventDefault();
                  go(a.id);
                }}
              >
                <img src={a.image} alt={t(a.title)} />
                <img loading="lazy" src={a.detail} alt="" />
              </a>
              {tools(a)}
              <button
                className="peek"
                aria-label={t("Privire rapidă|Быстрый просмотр")}
                onClick={() => {
                  preview(a.id);
                  show("peek");
                }}
              >
                <Eye size={18} />
                <span>{t("Privire rapidă|Быстрый просмотр")}</span>
              </button>
            </div>
            <button className="name" onClick={() => go(a.id)}>
              {t(a.title)}
            </button>
            <small>
              {a.sizes.split(";")[0]} cm · {t(a.material)}
            </small>
            {swatches(a)}
            {price(a) < a.price && <del>{money(a.price)}</del>}
            <div className="row">
              <b>{money(price(a))}</b>
              <button
                className="green"
                aria-label={t("Adaugă|Добавить")}
                disabled={a.stockCount === 0}
                onClick={() => add(a)}
              >
                <ShoppingBag size={18} />
                <span className="basket-caption">{t("În coș|В корзину")}</span>
              </button>
            </div>
            <small className="stock">
              {a.stockCount >= 0
                ? `${a.stockCount} ${t("buc. în stoc|шт. в наличии")}`
                : t(a.stock)}
            </small>
          </div>
        ))}
      </div>
    );
  }
  const [filtersOpen, toggleFilters] = state(false);
  const [rail, setRail] = state({ left: false, right: false });
  function measureRail() {
    const el = document.getElementById("popular-rail");
    if (el)
      setRail({
        left: el.scrollLeft > 1,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      });
  }
  useEffect(() => {
    const el = document.getElementById("popular-rail");
    if (!el) return;
    const observer = new ResizeObserver(measureRail);
    observer.observe(el);
    measureRail();
    return () => observer.disconnect();
  }, [current, p, lang, cats.length]);
  function scrollCategories(direction: number) {
    const el = document.getElementById("popular-rail");
    if (el)
      el.scrollBy({
        left: direction * el.clientWidth * 0.82,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  function categories(menu = false) {
    return (
      <div
        id={menu ? undefined : "popular-rail"}
        onScroll={menu ? undefined : measureRail}
        className={menu ? "tiles mega" : "tiles"}
      >
        {cats
          .filter((c) => offline || all.some((a) => a.category === c.id))
          .map((c) => (
            <div className="category-entry" key={c.id}>
              <a
                href={offline ? "#" : shopPath(lang, "c", c)}
                key={c.id}
                className={
                  categoryActive(c.id)
                    ? "category-tile is-selected"
                    : "category-tile"
                }
                aria-current={current?.id === c.id ? "page" : undefined}
                onClick={(event) => {
                  if (offline) {
                    event.preventDefault();
                    list(
                      all.filter((a) => a.category === c.id).map((a) => a.id),
                    );
                  }
                }}
              >
                <img
                  width={160}
                  height={160}
                  src={
                    c.menuImage || all.find((a) => a.category === c.id)?.image
                  }
                  alt=""
                />
                <span>{t(c.title)}</span>
              </a>
              {menu &&
                subs
                  .filter(
                    (sub) =>
                      sub.category === c.id &&
                      all.some(
                        (x) => x.category === c.id && x.subcategory === sub.id,
                      ),
                  )
                  .map((sub) => (
                    <button
                      className="sub-link"
                      key={sub.id}
                      onClick={() =>
                        list(
                          all
                            .filter(
                              (x) =>
                                x.category === c.id && x.subcategory === sub.id,
                            )
                            .map((x) => x.id),
                        )
                      }
                    >
                      {t(sub.title)}
                    </button>
                  ))}
            </div>
          ))}
      </div>
    );
  }
  const asset = (s: string) =>
    offline
      ? (window as any).photos["/brand/" + s + ".svg"]
      : "/brand/" + s + ".svg";
  const logo = (
    <button className="logo" onClick={() => go(null)}>
      <img src={asset("nova")} alt="NovaMobil.md" />
    </button>
  );
  const selected = filter
    .map(get)
    .filter(Boolean)
    .filter(
      (a) =>
        price(a) >= limits.min &&
        price(a) <= limits.max &&
        facets.every((k) => !limits[k] || a[k].split(";").includes(limits[k])),
    )
    .sort((a, b) =>
      sort === "up"
        ? price(a) - price(b)
        : sort === "down"
          ? price(b) - price(a)
          : 0,
    );
  const demo = t(
    "Demo · Produse, imagini și prețuri ilustrative|Демо · Примеры товаров, изображений и цен",
  );
  return (
    <>
      <div className="strip">
        <div className="wrap row">
          <span>{demo}</span>
          <button onClick={() => show("info")}>
            <Truck />
            {t("Livrare și montaj|Доставка и сборка")}
          </button>
          <button
            aria-label={ru ? "Română" : "Русский"}
            onClick={() => go(id, ru ? "ro" : "ru")}
          >
            <Languages />
            <span className="locale">
              <b style={{ opacity: ru ? 0.67 : 1 }}>RO</b> /{" "}
              <b style={{ opacity: ru ? 1 : 0.67 }}>RU</b>
            </span>
          </button>
        </div>
      </div>
      <header className="wrap">
        <div className="head">
          {logo}
          <form
            className="find"
            onSubmit={(e) => {
              e.preventDefault();
              if (matches.length) list(matches.map((a) => a.id));
              else show("find");
            }}
          >
            <input
              type="search"
              placeholder={t(
                "Caută produse, culori sau dimensiuni|Поиск по названию, цвету или размеру",
              )}
              value={search}
              onFocus={() => show("find")}
              onChange={(e) => {
                query(e.target.value);
                show("find");
              }}
            />
            <button aria-label={t("Caută|Найти")}>
              <Search />
            </button>
            {panel === "find" && search && (
              <div className="suggest">
                {matches.slice(0, 6).map((a) => (
                  <button type="button" key={a.id} onClick={() => go(a.id)}>
                    <img width="48" src={a.image} alt="" />
                    {t(a.title)} · {money(price(a))}
                  </button>
                ))}
                {!matches.length && t("Niciun rezultat|Ничего не найдено")}
              </div>
            )}
          </form>
          <button className="contact" onClick={() => show("contact")}>
            <Phone size={20} />
            {contact.phone || t("Contacte|Связь")}
          </button>
          {actions.map(([k, l, Icon, count]) => (
            <button
              key={k}
              className="action"
              aria-label={t(l)}
              onClick={() => show(k)}
            >
              <Icon />
              <span>{t(l)}</span>
              {(count > 0 || k === "bag") && <em>{count}</em>}
            </button>
          ))}
        </div>
        <nav>
          <button
            className="green"
            onClick={() => show(panel === "menu" ? "" : "menu")}
          >
            <Menu />
            {t("Catalog|Каталог")}
          </button>
          {cats
            .filter((c) => offline || all.some((a) => a.category === c.id))
            .slice(0, 6)
            .map((c) => (
              <a
                href={offline ? "#" : shopPath(lang, "c", c)}
                key={c.id}
                className={
                  categoryActive(c.id)
                    ? "nav-category is-selected"
                    : "nav-category"
                }
                aria-current={current?.id === c.id ? "page" : undefined}
                onClick={(event) => {
                  if (offline) {
                    event.preventDefault();
                    list(
                      all.filter((a) => a.category === c.id).map((a) => a.id),
                    );
                  }
                }}
              >
                {t(c.title)}
              </a>
            ))}
          {offers.length > 0 && (
            <button
              style={{ color: "#007A53" }}
              onClick={() => {
                leaveDetail();
                requestAnimationFrame(() =>
                  document.getElementById("offers")?.scrollIntoView(),
                );
              }}
            >
              <BadgePercent size={20} />
              {t("Oferte|Акции")}
            </button>
          )}
        </nav>
        {panel === "menu" && (
          <div className="catalog">
            <div className="row">
              <strong>{t("Categorii și modele|Категории и модели")}</strong>
              <button aria-label={t("Închide|Закрыть")} onClick={clear}>
                <X />
              </button>
            </div>
            {categories(true)}
            <div className="links picks">
              <strong>{t("Recomandate|Рекомендуем")}</strong>
              {[0, 1, 3]
                .map(get)
                .filter(Boolean)
                .map((a) => (
                  <button key={a.id} onClick={() => go(a.id)}>
                    {t(a.title)} · {money(price(a))}
                  </button>
                ))}
            </div>
            <div className="links">
              {roomNames.map((n, i) => (
                <button key={n} onClick={() => group(rooms[i])}>
                  {t(n)}
                </button>
              ))}
            </div>
            <div className="links">
              {[
                ["results", "Recomandate|Рекомендуем"],
                ["collections", "Colecții|Коллекции"],
                ["inspire", "Idei|Идеи"],
                ...(offers.length ? [["offers", "Oferte|Акции"]] : []),
              ].map(([a, l]) => (
                <button
                  key={a}
                  onClick={() => {
                    if (a === "results") reset();
                    jump(a);
                  }}
                >
                  {t(l)}
                </button>
              ))}
              <button onClick={() => list(every)}>
                {t("Toate produsele|Все товары")} <ArrowRight />
              </button>
            </div>
          </div>
        )}
      </header>
      <main
        className="wrap"
        onClick={() => {
          if (["menu", "find"].includes(panel)) clear();
        }}
      >
        {p ? (
          <>
            <button className="back" onClick={() => go(null)}>
              <ChevronLeft />
              {t("Acasă|Главная")}
            </button>
            <div className="product">
              <div>
                <button className="zoom" onClick={() => show("zoom")}>
                  <img src={pic ? p.detail : p.image} alt={t(p.title)} />
                  <Maximize2 />
                </button>
                <div className="flex gap-2">
                  {[p.image, p.detail].map((src, i) => (
                    <button key={src} onClick={() => I(i)}>
                      <img
                        width="86"
                        src={src}
                        alt={t("Imagine|Фото") + (i + 1)}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="details">
                <h1>{t(p.title)}</h1>
                {tools(p)}
                <h2>{money(price(p))}</h2>
                <p>
                  {p.stockCount >= 0
                    ? `${p.stockCount} ${t("buc. în stoc|шт. в наличии")}`
                    : t(p.stock)}{" "}
                  · {t(p.material)}
                </p>
                {[p.colors, p.sizes].map((v, i) => (
                  <div key={i}>
                    <b>
                      {i
                        ? t("Dimensiuni (cm)|Размеры (см)")
                        : t("Culoare|Цвет")}
                    </b>
                    <div className="flex flex-wrap gap-2">
                      {v.split(";").map((x, j) => (
                        <button
                          key={j}
                          aria-pressed={j === (i ? size : color)}
                          onClick={() => (i ? S(j) : C(j))}
                        >
                          {t(x)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <button
                  className="green buy"
                  disabled={p.stockCount === 0}
                  onClick={() => add(p, size, color)}
                >
                  <ShoppingBag />
                  {t("Adaugă în coș|В корзину")}
                </button>
                <label>
                  {t(
                    "Livrare demo · distanța din Orhei (km)|Демо доставки · расстояние от Оргеева (км)",
                  )}
                  <input
                    type="number"
                    min="0"
                    max="500"
                    placeholder="km"
                    value={km}
                    onChange={(e) => K(e.target.value)}
                  />
                </label>
                <p>
                  {km && +km >= 0 && +km <= 500
                    ? money(150 + 8 * Math.ceil(+km)) + " · "
                    : ""}
                  {t(
                    "Simulare: 150 MDL + 8 MDL/km. Montajul se confirmă separat.|Пример: 150 MDL + 8 MDL/км. Сборка согласуется отдельно.",
                  )}
                </p>
                <button onClick={() => show("contact")}>
                  <Phone />
                  {t("Comandă telefonică|Заказ по телефону")}
                </button>
              </div>
            </div>
            <h2>{t("Produse similare|Похожие товары")}</h2>
            {cards(
              all
                .filter((a) => a.id !== id)
                .sort(
                  (a, b) =>
                    Number(b.material === p.material) -
                    Number(a.material === p.material),
                )
                .slice(0, 4),
            )}
          </>
        ) : (
          <>
            {!current && (
              <>
                {hero && (
                  <section className="hero">
                    <article>
                      <small>
                        {t(
                          cats.find((c) => c.id === hero.category)?.title ||
                            "NovaMobil",
                        )}{" "}
                        / {String(page + 1).padStart(2, "0")} —{" "}
                        {String(banners.length).padStart(2, "0")}
                      </small>
                      <h1>{t(banner.title)}</h1>
                      <span>
                        {t(
                          (
                            {
                              0: "Linii rotunjite și texturi moi pentru seri în familie.|Мягкие линии и фактуры для семейных вечеров.",
                              1: "Un pat tapițat în tonuri calde, pentru un dormitor liniștit.|Мягкое изголовье и тёплые оттенки для спокойного сна.",
                              5: "O masă rotundă aduce pe toată lumea mai aproape.|Круглый стол сближает всю семью.",
                            } as Record<number, string>
                          )[hero.id] || hero.material,
                        )}
                      </span>
                      <p>
                        <span className="hero-name">
                          {t(hero.title)} · {hero.sizes.split(";")[0]} cm
                        </span>{" "}
                        <b>{money(price(hero))}</b>
                      </p>
                      <button className="green" onClick={() => go(hero.id)}>
                        {t("Descoperă produsul|Подробнее")}
                        <ArrowRight />
                      </button>
                    </article>
                    <img
                      key={hero.id}
                      fetchPriority="high"
                      src={hero.image}
                      alt={t(hero.title)}
                    />
                    <div className="arrows">
                      {[-1, 1].map((d) => (
                        <button
                          key={d}
                          aria-label={
                            d < 0 ? t("Anterior|Назад") : t("Următor|Далее")
                          }
                          onClick={() =>
                            slide((page + d + banners.length) % banners.length)
                          }
                        >
                          {d < 0 ? <ChevronLeft /> : <ChevronRight />}
                        </button>
                      ))}
                    </div>
                  </section>
                )}
                <div className="service-strip">
                  <button onClick={() => show("info")}>
                    <Truck />
                    {t("Livrare și montaj|Доставка и сборка")}
                  </button>
                  <button onClick={() => show("cmp")}>
                    <ChartNoAxesColumn />
                    {t("Compară produse|Сравнить товары")}
                  </button>
                  <button onClick={() => show("contact")}>
                    <Phone />
                    {t("Cere o consultație|Получить консультацию")}
                  </button>
                </div>
                <div className="row category-title">
                  <h2>{t("Categorii populare|Популярные категории")}</h2>
                  {(rail.left || rail.right) && (
                    <div className="rail-controls">
                      {[-1, 1].map((d) => (
                        <button
                          key={d}
                          aria-controls="popular-rail"
                          aria-label={
                            d < 0
                              ? t("Categorii anterioare|Предыдущие категории")
                              : t("Categorii următoare|Следующие категории")
                          }
                          disabled={d < 0 ? !rail.left : !rail.right}
                          onClick={() => scrollCategories(d)}
                        >
                          {d < 0 ? <ChevronLeft /> : <ChevronRight />}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    onClick={() => {
                      window.scrollTo(0, 0);
                      show("menu");
                    }}
                  >
                    {t("Toate|Все")}
                    <ArrowRight />
                  </button>
                </div>
                {categories()}
                <div className="promos">
                  {promo(1, "Pentru dormitor|Для спальни")}
                  {promo(5, "Pentru sufragerie|Для столовой")}
                </div>
              </>
            )}
            {current && (
              <h1 className="category-heading">{t(current.title)}</h1>
            )}
            <div id="results" className="row">
              <h2>
                {filter.length
                  ? t("Selecția ta|Ваш выбор")
                  : t("Recomandările noastre|Рекомендуем")}
              </h2>
              {!filter.length && (
                <button
                  className="filter-toggle"
                  aria-controls="shop-filters"
                  aria-expanded={filtersOpen}
                  onClick={() => toggleFilters(!filtersOpen)}
                >
                  <SlidersHorizontal size={18} />
                  {t("Filtre|Фильтры")}
                </button>
              )}
              {filter.length > 0 && (
                <button onClick={reset}>
                  <X />
                  {t("Resetare|Сброс")}
                </button>
              )}
            </div>
            <div
              id="shop-filters"
              className="filters"
              hidden={!filter.length && !filtersOpen}
            >
              <label>
                <span>
                  {t("Preț|Цена")} · {limits.min} – {money(limits.max)}
                </span>
                <div>
                  <input
                    aria-label={t("Minim|Минимум")}
                    type="range"
                    min="0"
                    max={ceiling}
                    value={limits.min}
                    onChange={(e) =>
                      apply({ min: Math.min(+e.target.value, limits.max) })
                    }
                  />
                  <input
                    aria-label={t("Maxim|Максимум")}
                    type="range"
                    min="0"
                    max={ceiling}
                    value={limits.max}
                    onChange={(e) =>
                      apply({ max: Math.max(+e.target.value, limits.min) })
                    }
                  />
                </div>
              </label>
              {facets.map((k, i) => {
                let title = t(
                  ["Dimensiuni|Размеры", "Material|Материал", "Culoare|Цвет"][
                    i
                  ],
                );
                return (
                  <select
                    key={k}
                    aria-label={title}
                    value={limits[k]}
                    onChange={(e) => apply({ [k]: e.target.value })}
                  >
                    <option value="">{title}</option>
                    {Array.from(
                      new Set(all.flatMap((x) => x[k].split(";"))),
                    ).map((v) => (
                      <option value={v} key={v}>
                        {t(v)}
                        {i === 0 ? " cm" : ""}
                      </option>
                    ))}
                  </select>
                );
              })}
              <select
                aria-label="Sort"
                value={sort}
                onChange={(e) => {
                  order(e.target.value);
                  if (!filter.length) set(every);
                }}
              >
                <option value="">{t("Sortare|Сортировка")}</option>
                <option value="up">MDL ↑</option>
                <option value="down">MDL ↓</option>
              </select>
            </div>
            {filter.length > 0 && (
              <p className="total">
                {t("Rezultate|Результаты")} · {selected.length}{" "}
                {active && !selected.length && (
                  <button onClick={() => limit(blank)}>
                    {t("Șterge filtrele|Очистить фильтры")}
                  </button>
                )}
              </p>
            )}
            {cards(filter.length ? selected : all.slice(0, 4))}
            <button className="more" onClick={() => list(all.map((a) => a.id))}>
              {t("Toate produsele|Все товары")}
              <ArrowRight />
            </button>
            {!current && !filter.length && (
              <section className="advice">
                <div>
                  <h2>{t("Ce mobilă cauți?|Какую мебель вы ищете?")}</h2>
                  <p>
                    {t(
                      "Spune-ne ce dimensiuni, culori și buget ai în minte.|Расскажите о нужных размерах, цветах и бюджете.",
                    )}
                  </p>
                </div>
                <button className="green" onClick={() => show("contact")}>
                  {t("Solicită o ofertă|Оставить заявку")}
                  <ArrowRight size={18} />
                </button>
              </section>
            )}
            {offers.length > 0 && (
              <div id="offers">
                <h2>{t("Oferte speciale|Специальные предложения")}</h2>
                {cards(offers)}
              </div>
            )}
            <h2>{t("Colecții pe camere|Коллекции по комнатам")}</h2>
            <div className="rooms">
              {[
                "Living|Гостиная",
                "Dormitor|Спальня",
                "Sufragerie|Столовая",
                "Copii|Детская",
                "Oficiu|Кабинет",
              ].map((v, i) => {
                let group = all.filter((a) =>
                  [[0, 7], [4, 1, 2, 3], [5, 6], [8], [9]][i].includes(
                    a.category,
                  ),
                );
                return group.length ? (
                  <button key={v} onClick={() => list(group.map((a) => a.id))}>
                    <img src={group[0].image} alt="" />
                    {t(v)}
                  </button>
                ) : null;
              })}
            </div>
            <h2>{t("Noutăți|Новинки")}</h2>
            {cards(all.slice(-4).reverse())}
            <h2 id="collections">
              {t("Colecții de mobilier|Коллекции мебели")}
            </h2>
            <div className="collections">
              {[
                ["Stejar natural|Натуральный дуб", 3, 5, 7, 9],
                ["Texturi moi|Мягкие фактуры", 1, 0, 6],
              ].map(([title, ...ids]) => (
                <button key={title} onClick={() => group(ids as number[])}>
                  <img
                    loading="lazy"
                    src={all.find((a) => a.category === ids[0])?.detail}
                    alt=""
                  />
                  <strong>{t(String(title))}</strong>
                  <ArrowRight />
                </button>
              ))}
            </div>
            <section id="inspire">
              <img
                loading="lazy"
                src={
                  offline
                    ? (window as any).photos["/interior.webp"]
                    : "/interior.webp"
                }
                alt={t("Living și sufragerie|Гостиная и столовая")}
              />
              <div>
                <small>{t("Idei de amenajare|Идеи для интерьера")}</small>
                <h2>{t("O cameră, două zone|Одна комната, две зоны")}</h2>
                <p>
                  {t(
                    "Așază masa lângă fereastră și delimitează zona de relaxare cu un covor. Repetă nuanța lemnului în ambele zone pentru a le lega vizual.|Поставьте стол у окна и выделите зону отдыха ковром. Повторите оттенок дерева в обеих зонах, чтобы объединить пространство.",
                  )}
                </p>
                <button onClick={() => group([0, 5, 6, 7])}>
                  {t("Vezi piesele|Подобрать мебель")}
                  <ArrowRight />
                </button>
              </div>
            </section>
            {recent.some((n) => get(n)) && (
              <>
                <h2>{t("Vizualizate recent|Вы недавно смотрели")}</h2>
                {cards(recent.map(get).filter(Boolean))}
              </>
            )}
          </>
        )}
        <button className="shipping" onClick={() => show("info")}>
          <Truck />
          {t(
            "Livrare în Moldova · Estimează costul pe pagina produsului|Доставка по Молдове · Расчёт на странице товара",
          )}
          <ArrowRight />
        </button>
      </main>
      <div className="mobileNav">
        <button onClick={() => go(null)}>
          <Home />
          {t("Acasă|Главная")}
        </button>
        <button
          onClick={() => {
            window.scrollTo(0, 0);
            show(panel === "menu" ? "" : "menu");
          }}
        >
          <Menu />
          {t("Catalog|Каталог")}
        </button>
        {actions.map(([k, l, Icon, count]) => (
          <button key={k} onClick={() => show(k)}>
            <Icon />
            {t(l)}
            {count > 0 && <em>{count}</em>}
          </button>
        ))}
      </div>
      <footer>
        <div className="wrap row">
          {logo}
          <button onClick={() => show("info")}>
            {t("Livrare și montaj|Доставка и сборка")}
          </button>
          <button onClick={() => show("contact")}>
            {t("Contacte|Контакты")}
          </button>
          <button onClick={() => show("privacy")}>
            {t("Confidențialitate|Конфиденциальность")}
          </button>
          <small>© NovaMobil.md</small>
        </div>
        <div className="wrap footlinks">
          <div>
            <strong>{t("Mobilă|Мебель")}</strong>
            {cats.slice(0, 5).map((c) => (
              <button key={c.id} onClick={() => group([c.id])}>
                {t(c.title)}
              </button>
            ))}
          </div>
          <div>
            <strong>{t("Camere|Комнаты")}</strong>
            {roomNames.map((n, i) => (
              <button key={n} onClick={() => group(rooms[i])}>
                {t(n)}
              </button>
            ))}
          </div>
          <div>
            <strong>{t("Cumpărături|Покупки")}</strong>
            {actions.map(([k, l]) => (
              <button key={k} onClick={() => show(k)}>
                {t(l)}
              </button>
            ))}
            <button onClick={() => show("contact")}>
              {t("Comandă rapidă|Быстрый заказ")}
            </button>
          </div>
          <div>
            <strong>NovaMobil.md</strong>
            <p>{demo}</p>
            <Analytics lang={lang} productId={id} enabled={!offline} />
            <button onClick={() => go(id, ru ? "ro" : "ru")}>RO / RU</button>
          </div>
        </div>
      </footer>
      {panel && !["menu", "find"].includes(panel) && (
        <div className="overlay" onClick={clear}>
          <aside
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label={t("Închide|Закрыть")}
              onClick={clear}
            >
              <X />
            </button>
            <h2>
              {t(
                actions.find((a) => a[0] === panel)?.[1] ||
                  (
                    {
                      contact: "Contacte|Контакты",
                      info: "Livrare și montaj|Доставка и сборка",
                      privacy: "Confidențialitate|Конфиденциальность",
                    } as Record<string, string>
                  )[panel] ||
                  "",
              )}
            </h2>
            {panel === "peek" && sample && (
              <div className="quick">
                <img src={sample.image} alt={t(sample.title)} />
                <h2>{t(sample.title)}</h2>
                <p>
                  {sample.sizes.split(";").join(" / ")} cm ·{" "}
                  {t(sample.material)}
                </p>
                {swatches(sample)}
                <h3>{money(price(sample))}</h3>
                <button
                  className="green"
                  disabled={sample.stockCount === 0}
                  onClick={() => add(sample)}
                >
                  {t("Adaugă în coș|В корзину")}
                </button>
                <button onClick={() => go(sample.id)}>
                  {t("Alege varianta|Выбрать вариант")}
                  <ArrowRight />
                </button>
              </div>
            )}
            {panel === "zoom" && p && (
              <img src={pic ? p.detail : p.image} alt={t(p.title)} />
            )}
            {panel === "contact" && contact.phone && (
              <a href={"tel:" + contact.phone}>{contact.phone}</a>
            )}
            {panel === "contact" && contact.email && (
              <a href={"mailto:" + contact.email}>{contact.email}</a>
            )}
            {panel === "contact" && !offline && (
              <ContactForm lang={lang} productId={id} />
            )}
            {panel === "privacy" &&
              t(
                "Statistica anonimă se activează doar cu acordul tău. Datele din formular sunt folosite exclusiv pentru a răspunde solicitării.|Анонимная статистика включается только с вашего согласия. Данные формы используются только для ответа на запрос.",
              )}
            {panel === "info" &&
              t(
                "Pe pagina fiecărui produs poți simula livrarea din Orhei. Costul real, termenul și montajul se stabilesc înainte de comandă.|На странице товара можно рассчитать примерную доставку из Оргеева. Стоимость, сроки и сборка уточняются до заказа.",
              )}
            {(panel === "fav" || panel === "cmp") && (
              <>
                {!prefs[panel].length && t("Lista este goală|Список пуст")}
                {prefs[panel]
                  .map(get)
                  .filter(Boolean)
                  .map((a) => (
                    <div key={a.id} className="line">
                      <img width="90" src={a.image} alt="" />
                      <div>
                        <button onClick={() => go(a.id)}>{t(a.title)}</button>
                        <p>{money(price(a))}</p>
                        {a.sizes.replaceAll(";", " / ")} cm · {t(a.material)}
                        <p>
                          {a.colors
                            .split(";")
                            .map((x) => t(x))
                            .join(", ")}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          toggle(panel === "fav" ? "fav" : "cmp", a.id)
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
              </>
            )}
            {panel === "bag" && (
              <>
                {!bag.length && t("Coșul este gol|Корзина пуста")}
                {bag.map((x, i) => (
                  <div className="line" key={i}>
                    <img width="80" src={get(x.id).image} alt="" />
                    <div>
                      {t(get(x.id).title)} · {money(price(get(x.id)) * x.n)}
                      <small>
                        {t(x.color)} · {x.size} cm
                      </small>
                      <div className="flex gap-3">
                        {[-1, 0, 1].map((d) =>
                          d ? (
                            <button
                              key={d}
                              onClick={() => {
                                N("");
                                save({
                                  ...prefs,
                                  bag: bag
                                    .map((y) =>
                                      x === y ? { ...y, n: y.n + d } : y,
                                    )
                                    .filter((y) => y.n),
                                });
                              }}
                            >
                              {d < 0 ? <Minus /> : <Plus />}
                            </button>
                          ) : (
                            <span key={d}>{x.n}</span>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {!!bag.length && (
                  <>
                    <h3>
                      {t("Total fără livrare|Итого без доставки")} ·{" "}
                      {money(
                        bag.reduce((s, x) => s + price(get(x.id)) * x.n, 0),
                      )}
                    </h3>
                    <CheckoutForm
                      cart={bag}
                      estimatedTotal={bag.reduce(
                        (total, line) => total + price(get(line.id)) * line.n,
                        0,
                      )}
                      lang={lang}
                      onComplete={() =>
                        save((current) => ({ ...current, bag: [] }))
                      }
                    />
                  </>
                )}
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
