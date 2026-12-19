"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, LayoutGrid, Ruler, Truck, Heart } from "lucide-react";
import { companyPath, sections } from "./company";
import { shopPath } from "./paths";

type ProductCard = { id: number; title: string; image: string; category: number; href: string; amount: string };
type Category = { id: number; title: string };

export default function MobileReferenceHome({
  lang, featured, products, categories, catalogUrl, demo, onContact, onFavorites, onLanguage,
}: {
  lang: "ro" | "ru"; featured: ProductCard; products: ProductCard[]; categories: Category[];
  catalogUrl: string; demo?: string; onContact: () => void; onFavorites: () => void; onLanguage: () => void;
}) {
  const ru = lang === "ru";
  const t = (ro: string, rus: string) => ru ? rus : ro;
  const reduced = useReducedMotion();
  const rooms = [
    { title: t("Living", "Гостиная"), category: categories.find(c => /^Living\|/.test(c.title)) || categories.find(c => c.id === featured.category), src: "/brand/categories/living.webp" },
    { title: t("Dormitor", "Спальня"), category: categories.find(c => /^(Paturi|Dormitoare)\|/.test(c.title)), src: "/brand/categories/dormitoare.webp" },
  ];
  return <div className="nm-mobile-home">
    <section className="nm-mh-hero" aria-labelledby="nm-mh-title">
      <img className="nm-mh-hero-img" src={featured.image} alt={featured.title} fetchPriority="high" />
      <div className="nm-mh-hero-copy">
        <p>{featured.title}{demo && <span> · {t("Demo", "Демо")}</span>}</p>
        <h1 id="nm-mh-title">{t("Confortul arată bine acasă.", "Дома начинается уют.")}</h1>
        <div className="nm-mh-hero-shop">
          <motion.a href={featured.href} whileTap={reduced?undefined:{scale:.96}} transition={{duration:.16}}>{t("Vezi produsul", "Смотреть товар")}</motion.a>
          <strong>{featured.amount}</strong>
        </div>
      </div>
    </section>
    <nav className="nm-mh-benefits" aria-label={t("Acces rapid", "Быстрый доступ")}>
      <a href={catalogUrl} aria-label={t("Catalog de mobilă","Каталог мебели")}><LayoutGrid size={19} strokeWidth={1.8}/><b>{t("Catalog", "Каталог")}</b><small>{t("Mobilă", "Мебель")}</small></a>
      <a href={featured.href}><Ruler size={19} strokeWidth={1.8}/><b>{t("Dimensiuni", "Размеры")}</b><small>{t("Pe produs", "В товаре")}</small></a>
      <a href={companyPath("delivery", lang)}><Truck size={19} strokeWidth={1.8}/><b>{t("Livrare", "Доставка")}</b><small>{t("În Moldova", "По Молдове")}</small></a>
      <button type="button" onClick={onFavorites}><Heart size={19} strokeWidth={1.8}/><b>{t("Favorite", "Избранное")}</b><small>{t("Modele salvate", "Ваш выбор")}</small></button>
    </nav>
    {products.length > 0 && <section className="nm-mh-section" aria-labelledby="nm-mh-collection">
      <div className="nm-mh-heading">
        <h2 id="nm-mh-collection">{t("Descoperă colecția", "Смотреть коллекцию")}</h2>
        <a href={catalogUrl}>{t("Vezi toate", "Все товары")}</a>
      </div>
      <div className="nm-mh-grid">
        {products.slice(0, 2).map(p => <a key={p.id} href={p.href} className="nm-mh-product" data-mh-reveal>
          <img src={p.image} alt="" loading="lazy" />
          <strong>{p.title}</strong><small>{p.amount}</small>
        </a>)}
      </div>
    </section>}
    <section className="nm-mh-section" aria-labelledby="nm-mh-about">
      <div className="nm-mh-heading">
        <h2 id="nm-mh-about">{t("Cunoaște NovaMobil", "Знакомьтесь: NovaMobil")}</h2>
        <a href={companyPath("about", lang)}>{t("Despre noi", "О нас")}</a>
      </div>
      <div className="nm-mh-grid">
        <a href={companyPath("about", lang)} className="nm-mh-story" data-mh-reveal>
          <img src="/interior.webp" alt="" loading="lazy" /><strong>{t("Despre magazin", "О магазине")}</strong>
        </a>
        <a href={companyPath("contacts", lang)} className="nm-mh-story" data-mh-reveal>
          <img src="/6.webp" alt="" loading="lazy" /><strong>{t("Cum ne găsești", "Как с нами связаться")}</strong>
        </a>
      </div>
    </section>
    <section className="nm-mh-section" aria-labelledby="nm-mh-rooms">
      <div className="nm-mh-heading"><h2 id="nm-mh-rooms">{t("Mobilă pentru spațiul tău", "Мебель для вашего дома")}</h2></div>
      <div className="nm-mh-grid">
        {rooms.filter(room => room.category).map(({title,category,src}) => category && <a key={title} className="nm-mh-room" href={shopPath(lang,"c",category)} data-mh-reveal>
          <img src={src} alt="" loading="lazy" /><strong>{title}</strong>
        </a>)}
      </div>
    </section>
    <section className="nm-mh-call">
      <h2>{t("Ai nevoie de ajutor?", "Нужна помощь?")}</h2>
      <p>{t("Discutăm despre dimensiuni, culori și livrare.", "Подскажем по размерам, цветам и доставке.")}</p>
      <motion.button type="button" onClick={onContact} whileTap={reduced?undefined:{scale:.96}} transition={{duration:.16}}>
        {t("Contactează-ne", "Связаться с нами")} <ArrowUpRight size={15}/>
      </motion.button>
    </section>
    <footer className="nm-mh-footer">
      <a className="nm-mh-mark" href={"/"+lang}>NOVAMOBIL</a>
      <nav aria-label={t("Informații", "Информация")}>
        <a href={catalogUrl}>{t("Catalog", "Каталог")}</a>
        {(["contacts","delivery","order","payment","returns","about","privacy","terms"] as const).map(k=><a href={companyPath(k,lang)} key={k}>{sections[k].title[Number(ru)]}</a>)}
        <button type="button" onClick={onLanguage} aria-label={t("Schimbă limba în rusă","Переключить на румынский")}>{ru?"Română":"Русский"}</button>
      </nav>
      {demo&&<small>{demo}</small>}
    </footer>
  </div>;
}
