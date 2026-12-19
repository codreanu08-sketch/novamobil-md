"use client";
import AnimatedLogo from "./AnimatedLogo";
import { motion, useReducedMotion } from "motion/react";
import { flushSync } from "react-dom";
import {Plan, Finish, Contents} from "./ProductGuide";
import ProductSpecs from "./ProductSpecs";
import "./showcase.css";
import "./catalog.css";
import "./ruby.css";
import "./hyper-home.css";
import "./editorial-system.css";
import "./furniture-reference.css";
import "./storefront-white.css";
import "./storefront-app.css";
import "./product-mobile-reference.css";
import "./home-mobile-reference.css";
import "./unified-ios.css";
import MobileReferenceHome from "./MobileReferenceHome";
import { Sofa, BedDouble, Layers, DoorOpen, House, Table, Armchair, Tv, Baby, LampDesk, LayoutGrid } from "lucide-react";
import CartLines from "./CartLines";
import {facetCounts} from "./lib/facetCounts";
const categoryArt = ["canapele","paturi","saltele","dulapuri","dormitoare","mese","scaune","living","copii","oficiu"];
import HomeCampaign from "./HomeCampaign";
import HomeCategoryRail from "./HomeCategoryRail";
import Journal,{Routes,StoryLinks} from "./Journal";
import {blogPath,cityPath} from "./lib/journal";
import {productSeo} from "./lib/seo";
import Company from "./CompanyPage";
import {companyPath,sections,keys,type Section} from "./company";
import { rankMatches,restoredListing, facets, listing, listingQuery, pageSize, priceLookup, readListing, unpack, type Query } from "./lib/listing";
import { useMemo, useState as state, useEffect, useRef } from "react";
import {
  Check,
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
  List,
  Palette,
  Phone,
  Plus,
  Minus,

  Languages,
  SlidersHorizontal,
} from "lucide-react";

import { Catalog, items } from "./data";
import {featureOptions,features} from "./lib/features";
import {Sales,CallRequest} from "./Sales";
import RoomSets, {type Part} from "./RoomSets";
import Analytics from "./Analytics";
import ProductGallery from "./ProductGallery";
import ContactLinks from "./ContactLinks";
import ContactForm from "./ContactForm";
import Delivery from "./Delivery";
import {initialDestination} from "./lib/delivery";
import Comparison from "./Comparison";
import CheckoutForm from "./CheckoutForm";
import { catalogPath, shopPath } from "./paths";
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
  initialCompany,editorial,packed,listingParams,initialPage,optimizeImages=false,
  product,
  category,
  catalog = false,
  offline = false,
  previewOnly = false,
}: {
  initialPage?:{ids:number[];count:number};
  data: Catalog;optimizeImages?:boolean;packed?:Parameters<typeof unpack>[0];listingParams?:Query;
  initial: string;
  initialCompany?:Section;editorial?:{story:number;zone?:import("./lib/delivery").Zone};
  product: number | null;
  category?: number;
  catalog?: boolean;
  offline?: boolean;
  previewOnly?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [reading,setReading]=state(editorial);
  const [company,setCompany]=state(initialCompany);
  const {

    categories: cats,
    subcategories: subs,
    banners,
    discounts,
    settings: [contact],
  } = data;
  const all=useMemo(()=>packed?unpack(packed):data.products,[packed,data.products]);
  const defaultCampaign=banners.length===3 && banners.every((b,i)=>b.product===[0,1,5][i] && b.title===["Confortul de acasă|Уют вашего дома","Dimineți liniștite|Спокойное утро","La masă împreună|Вместе за столом"][i]);
  const byId=useMemo(()=>new Map(all.map(a=>[a.id,a])),[all]);
  const price=useMemo(()=>priceLookup(discounts),[discounts]);
  const ceiling=useMemo(()=>all.reduce((n,a)=>Math.max(n,price(a)),1),[all,price]);
  const first=useMemo(()=>readListing(listingParams||{},ceiling),[listingParams,ceiling]);
  const [number,setNumber]=state(first.number);
  const [offerPage,setOfferPage]=state(1);
  const [selectedCategory, changeCategory] = state(category);
  const current = cats.find((c) => c.id === selectedCategory);
  const categoryIds=useMemo(()=>current ? all.filter(a=>a.category===current.id).map(a=>a.id):[],[current,all]);
  const [lang, language] = state(initial),
    [id, select] = state(product),
    [panel, show] = state(""),
    [search, query] = state(""),
    [filter, set] = state<number[]>(catalog ? all.map(a=>a.id) : categoryIds),
    [page, slide] = state(0),
    [prefs, save] = state(empty),
    [ready, start] = state(false),
    [size, S] = state(0),
    [color, C] = state(0),
    [pic, I] = state(0),
    [destination,setDestination]=state(initialDestination),
    [sort, order] = state(first.sort),
    [note, N] = state("");
  const ru = lang === "ru",
    t = (v: string) => v.split("|")[+ru] || v.split("|")[0],
    p = id===null?undefined:byId.get(id),
    get = (n: number) => byId.get(n)!,
    banner = banners[page],
    hero = banner && get(banner.product),
    money = (n: number) => n.toLocaleString("fr-FR") + " MDL";
  const { fav, cmp, recent, bag } = prefs;
  const nav = useRef<HTMLElement>(null);
  const confirmationTimeout = useRef<number | undefined>(undefined);
  const [navHover, setNavHover] = state<number>();
  const [megaCategory, setMegaCategory] = state<number | null>(null);
  const [navFocus, setNavFocus] = state<number>();
  const [detailPreview, setDetailPreview] = state<string | null>(null);
  const [added, setAdded] = state<{ key: number; item: number } | null>(null);
  const addSequence = useRef(0);
  useEffect(() => () => window.clearTimeout(confirmationTimeout.current), []);
  useEffect(() => {
    const root = nav.current;
    if (!root) return;
    const measure = () => {
      const target = [...root.querySelectorAll<HTMLElement>(".nav-category")].find(
        (link) => link.dataset.category === String(navFocus ?? navHover),
      ) ?? root.querySelector<HTMLElement>(".nav-category.is-selected");
      root.dataset.indicator = target ? "visible" : "hidden";
      if (target) {
        root.style.setProperty("--galerie-nav-x", (target.offsetLeft + 6) + "px");
        root.style.setProperty("--galerie-nav-w", Math.max(0, target.offsetWidth - 12) + "px");
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    root.querySelectorAll(".nav-category").forEach((link) => observer.observe(link));
    return () => observer.disconnect();
  }, [navFocus, navHover, selectedCategory, id, lang, filter, all]);
  const [sharedComparison, setSharedComparison]=state<number[]|null>(null);
  useEffect(()=>{
    if(panel!=="cmp" && sharedComparison!==null)setSharedComparison(null);
  },[panel]);

  const blank = { attributes:{} as Record<string,string>, max: ceiling, min: 0, sizes: "", material: "", colors: "" };
  const [limits, limit] = state(first.limits),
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
    if (!p && !current && !company && !reading) return;
    setReading(undefined);
    setCompany(undefined);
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
  const every = useMemo(()=>all.map(x=>x.id),[all]);
  const categoryActive = (categoryId: number) =>
    filter.length > 0 &&
    filter.every((productId) => byId.get(productId)?.category === categoryId);
  function group(ids: number[]) {
    list(all.filter((x) => ids.includes(x.category)).map((x) => x.id));
  }

  const active =
    Object.values(limits.attributes).some(Boolean) || limits.min > 0 || limits.max < ceiling || facets.some((k) => limits[k]);
  function apply(change: Partial<typeof blank>) {
    setNumber(1);limit({ ...limits, ...change });
    if (!filter.length) set(every);
  }
  useEffect(()=>{
    try{
      const cached=JSON.parse(sessionStorage.getItem("nova-delivery")||"null");
      if(cached&&typeof cached.city==="string"&&Number.isInteger(cached.floor)&&cached.floor>=0&&cached.floor<=50&&typeof cached.assembly==="boolean"&&typeof cached.lift==="boolean")setDestination(cached);
    }catch{}
  },[]);
  useEffect(()=>{if(ready)try{sessionStorage.setItem("nova-delivery",JSON.stringify(destination))}catch{}},[destination,ready]);
  const [pick, pickCategory] = state("");
  const [pickerBudget, setBudget] = state("");
  const pool = pick === "" ? all : all.filter(a => String(a.category) === pick);
  const cap = pickerBudget === "" ? ceiling : Math.min(ceiling, Number(pickerBudget));
  const hits = pool.filter(a => price(a) <= cap).length;
  function reset() {
    setRanked(false);
    pickCategory("");
    setBudget("");
    set(catalog ? every : categoryIds);
    order("");
    setNumber(1);limit(blank);
  }
  const [extraId, setExtraId] = state("");
  const [extraColor, setExtraColor] = state(0);
  const [quickSize, fit] = state(0);
  const [quickColor, tint] = state(0);

  const [ranked,setRanked]=state(false);
  const [returnQuery,setReturnQuery]=state("");
  const parentCategory = cats.find((c) => c.id === p?.category);
  // Only a size match. The catalog has no certified bed/mattress relationships.
  function dimension(value: string) {
    const pair = value
      .trim()
      .match(/^(\d{2,3})\s*[xх×]\s*(\d{2,3})(?:\s*(?:cm|см))?$/i);
    return pair ? pair[1] + "x" + pair[2] : null;
  }
  const isBed =
    !!p && normalize(parentCategory?.title.split("|")[0] || "") === "paturi";
  const target = isBed ? dimension(p!.sizes.split(";")[size] || "") : null;
  const mattressCategories = new Set(
    cats
      .filter((c) => normalize(c.title.split("|")[0]) === "saltele")
      .map((c) => c.id),
  );
  const bedLines=bag.filter(x=>cats.some(c=>c.id===get(x.id).category&&normalize(c.title.split("|")[0])==="paturi"))
  const mattressLines=bag.filter(x=>mattressCategories.has(get(x.id).category))
  const checkSizes=bedLines.length===1&&mattressLines.length===1&&dimension(bedLines[0].size)&&dimension(mattressLines[0].size)&&dimension(bedLines[0].size)!==dimension(mattressLines[0].size)
  const matchesForBed = target
    ? all.flatMap((item) => {
        if (
          !mattressCategories.has(item.category) ||
          item.stockCount === 0 ||
          !item.colors
        )
          return [];
        const index = item.sizes
          .split(";")
          .findIndex((x) => dimension(x) === target);
        return index < 0 ? [] : [{ item, index }];
      })
    : [];
  const extra = matchesForBed.find((x) => String(x.item.id) === extraId);
  const fabric = extra?.item.colors.split(";") || [];
  const fabricIndex = fabric[extraColor] ? extraColor : 0;
  const total = (p ? price(p) : 0) + (extra ? price(extra.item) : 0);
  const extraFull = extra && atLimit(extra.item, extra.index, fabricIndex);
  const bundleQuery = extra
    ? "&mattress=" + extra.item.id + "&shade=" + fabricIndex
    : "";
  const selection = (item: P, s: number, c: number) =>
    [
      t(item.title) + " (#" + item.id + ")",
      item.sizes.split(";")[s] + " cm",
      t(item.colors.split(";")[c]),
    ].join(" · ");
  const summary = p
    ? [
        selection(p, size, color),
        ...(extra ? [selection(extra.item, extra.index, fabricIndex)] : []),
        t("Total fără livrare|Итого без доставки") + " · " + money(total),
      ].join("\n")
    : "";
  function openQuick(a: P, c = 0) {
    preview(a.id);
    fit(0);
    tint(c);
    show("peek");
  }
  function configured(a: P) {
    return a.sizes.includes(";") || a.colors.includes(";");
  }
  function atLimit(a: P, s: number, c: number) {
    const lines = bag.filter((x) => x.id === a.id);
    return (
      (a.stockCount >= 0 &&
        lines.reduce((sum, x) => sum + x.n, 0) >= a.stockCount) ||
      lines.some(
        (x) =>
          x.size === a.sizes.split(";")[s] &&
          x.color === a.colors.split(";")[c] &&
          x.n >= 10,
      )
    );
  }
  function choices(a: P, quick = false) {
    const chosenSize = quick ? quickSize : size,
      chosenColor = quick ? quickColor : color;
    return [a.colors, a.sizes].map((v, i) => (
      <div className="variant" key={i} data-variant={i?"size":"color"}>
        <b>{i ? t("Dimensiuni (cm)|Размеры (см)") : t("Culoare|Цвет")}{!i&&!quick&&v.split(";")[chosenColor]&&<span className="nm-selected-color"> · {t(v.split(";")[chosenColor])}</span>}</b>
        {!i&&!quick&&<span className="nm-ref-color-count">{v.split(";").length} {v.split(";").length===1?t("culoare|цвет"):t("culori|варианта")}</span>}
        <div className="flex flex-wrap gap-2">
          {v.split(";").map((x, j) => (
            <button
              key={j}
              title={t(x)}
              aria-pressed={j === (i ? chosenSize : chosenColor)}
              onClick={() => {
                if (i && !quick && size !== j) {
                  setExtraId("");
                  setExtraColor(0);
                }
                if (i) (quick ? fit : S)(j);
                else (quick ? tint : C)(j);
              }}
            >
              {!i && colors[x.split("|")[0]] && (
                <i style={{ background: colors[x.split("|")[0]] }} />
              )}
              <span>{t(x)}</span>
            </button>
          ))}
        </div>
      </div>
    ));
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
            onClick={() => openQuick(a, i)}
          />
        ))}
      </div>
    );
  }
  const promo = (a: P, caption: string) => {
    return a ? (
      <button key={a.id} className="promo" onClick={() => go(a.id)}>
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
  function returnHash(n:number|null){
    if(n===null||offline)return "";
    if(current&&get(n)?.category===current.id&&queryString)return "#catalog-"+current.id+queryString;
    if(p&&p.id===n&&returnQuery)return "#catalog-"+p.category+returnQuery;
    return "";
  }
  function go(n: number | null, l = lang, push = true) {
    const fromQuick = panel === "peek" && n === peek;
    const preserve = n !== null && (fromQuick || n === id);
    const nextSize = fromQuick ? quickSize : size,
      nextColor = fromQuick ? quickColor : color;
    if (push && !offline) {
      if(n!==null&&!current&&!p&&!reading&&!company){
        try{
          history.replaceState({...history.state,novaList:filter.length?{ids:filter,ranked,query:queryString,y:window.scrollY}:null},"")
        }catch{}
      }
      window.location.assign(
        reading&&n===null&&l!==lang?(reading.zone?cityPath(l,reading.zone):blogPath(l,reading.story<0?undefined:reading.story)):company && n===null && l!==lang?companyPath(company,l):current && n === null && l !== lang
          ? shopPath(l, "c", current)+queryString
          : catalog && n === null && l !== lang
          ? catalogPath(l)
          : link(n, l) +
              (preserve
                ? "?size=" +
                  nextSize +
                  "&color=" +
                  nextColor +
                  (fromQuick ? "" : bundleQuery)
                : "") + returnHash(n),
      );
      return;
    }
    if (push) history.pushState(null, "", link(n, l));
    setExtraId("");
    setExtraColor(0);
    language(l);
    select(n);
    clear();
    S(preserve ? nextSize : 0);
    C(preserve ? nextColor : 0);
    I(0);

    reset();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    try {
      const obj = JSON.parse(localStorage.nova3 || "{}");
      save({
        ...empty,
        ...obj,
        cmp: Array.isArray(obj.cmp)?Array.from(new Set<number>(obj.cmp.filter((n:number)=>byId.has(n)))):[],
        bag: (obj.bag || []).filter((x: Line) => get(x.id)),
      });
    } catch {}
    start(true);
    const incomingCart=()=>{if(!offline && location.hash.startsWith("#cart="))show("bag")}
    incomingCart()
    window.addEventListener("hashchange",incomingCart)
    if (p && !offline) {
      const args = new URLSearchParams(location.search);
      setReturnQuery(restoredListing(location.hash,p.category,ceiling));
      const valid = (key: string, options: string) => {
        const i = Number(args.get(key));
        return Number.isInteger(i) && i >= 0 && i < options.split(";").length
          ? i
          : 0;
      };
      S(valid("size", p.sizes));
      C(valid("color", p.colors));
      const mid = args.get("mattress");
      if (mid && isBed) {
        const mat = all.find(
          (x) => String(x.id) === mid && mattressCategories.has(x.category),
        );
        if (mat) {
          setExtraId(mid);
          setExtraColor(valid("shade", mat.colors));
        }
      }
    }
    const recoveryId = !offline
      ? new URLSearchParams(location.search).get("recover")
      : null;
    if(!offline&&!recoveryId&&!p&&!current){
      const previous=history.state?.novaList;
      if(!company&&!reading&&Array.isArray(previous?.ids)){
        const ids=previous.ids.filter((n:number)=>byId.has(n))
        if(ids.length){
          const saved=readListing(Object.fromEntries(new URLSearchParams(previous.query)),ceiling)
          set(ids);setRanked(!!previous.ranked);limit(saved.limits);order(saved.sort);setNumber(saved.number)
          requestAnimationFrame(()=>window.scrollTo(0,previous.y))
        }
        history.replaceState({...history.state,novaList:null},"")
      }
      const value=new URLSearchParams(location.search).get("compare")||"";
      if(/^\d{1,16}(,\d{1,16}){0,29}$/.test(value)){
        const ids=Array.from(new Set(value.split(",").map(Number).filter(n=>byId.has(n))));
        if(ids.length){setSharedComparison(ids);show("cmp");history.replaceState(null,"",location.pathname)}
      }
    }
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
        if(location.hash.startsWith("#cart="))return;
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
      window.removeEventListener("hashchange",incomingCart);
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
    if(offline||(!reading&&!company&&!p&&!current))document.title =
      (company?sections[company].title[+ru]:p
        ? t(p.title)
        : current
          ? t(current.title)
          : t("Mobilă în Moldova|Мебель в Молдове")) + " · NovaMobil.md";
    if (p && ready)
      save((v) => ({
        ...v,
        recent: [p.id, ...v.recent.filter((n) => n !== p.id)].slice(0, 8),
      }));
  }, [id, lang, ready, current,company]);
  function toggle(k: "fav" | "cmp", n: number) {
    save((prev) => ({
      ...prev,
      [k]: prev[k].includes(n)
        ? prev[k].filter((x) => x !== n)
        : [n, ...prev[k]],
    }));
  }
  useEffect(() => {
    if (!ready || offline || !p) return;
    const url = new URL(window.location.href);
    if (
      !extra &&
      !url.searchParams.has("mattress") &&
      !size &&
      !color &&
      !url.searchParams.has("size") &&
      !url.searchParams.has("color")
    )
      return;
    if (extra) {
      url.searchParams.set("mattress", String(extra.item.id));
      url.searchParams.set("shade", String(fabricIndex));
    } else {
      url.searchParams.delete("mattress");
      url.searchParams.delete("shade");
    }
    url.searchParams.set("size", String(size));
    url.searchParams.set("color", String(color));
    if (url.href !== location.href)
      history.replaceState(history.state, "", url.href);
  }, [size, color, p, ready, offline, bundleQuery]);
  function add(a: P, s = 0, c = 0, withMattress = false) {
    const parts = [{ item: a, index: s, tone: c }];
    if (withMattress && extra) parts.push({ ...extra, tone: fabricIndex });
    addParts(parts);
  }
  function buildBag(parts: Part[], base = bag) {
    const updated = [...base];
    for (const { item, index, tone, qty = 1 } of parts) {
      const line = {
        id: item.id,
        size: item.sizes.split(";")[index],
        color: item.colors.split(";")[tone],
        n: qty,
      };
      const count = updated.reduce((n,x)=>n+(x.id===item.id?x.n:0),0);
      if (!line.size || !line.color || qty<1 ||
          (item.stockCount>=0 && count+qty>item.stockCount)) return null;
      const at = updated.findIndex(
        (x) => x.id === line.id && x.size === line.size && x.color === line.color,
      );
      if ((updated[at]?.n ?? 0) + qty > 10) return null;
      if (at === -1) updated.push(line);
      else updated[at] = { ...updated[at], n: updated[at].n + qty };
    }
    return updated.length > 30 ? null : updated;
  }
  function addParts(parts: Part[]) {
    const updated = buildBag(parts);
    if (!updated) { show("bag"); return; }
    save({ ...prefs, bag: updated });
    N("");
    setAdded({ key: ++addSequence.current, item: parts[0].item.id });
    window.clearTimeout(confirmationTimeout.current);
    confirmationTimeout.current = window.setTimeout(() => setAdded(null), 2400);
    show("bag");
  }
  const salesProps = {
    all,bag,price,money,t,dim:dimension,build:buildBag,
    category:(a:P)=>normalize(cats.find(c=>c.id===a.category)?.title.split("|")[0]||""),
    go:(id:number)=>go(id),
    commit:(next:Line[])=>{ save({...prefs,bag:next});N("");show("bag"); }
  };
  const offers = useMemo(()=>all.filter(a=>price(a)<a.price),[all,price]);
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
  const matches = useMemo(()=>term
    ? rankMatches(all.filter((a) => {
        if (budget && price(a) > Number(budget[1].replace(/ /g, "")))
          return false;
        const haystack = clean(
          [
            a.title,
            cats.find((c) => c.id === a.category)?.title,
            a.material,
            a.colors,
            a.sizes,
            ...features(a).flatMap(f=>/^(nu|нет|no)$/i.test(f.value.split("|")[0].trim())?[]:[f.name,f.value]),
          ].join(" "),
        );
        return words.every((w) => haystack.includes(w));
      }),words,clean)
    : [],[term,all,cats,price]);
  function list(ids: number[]) {
    setRanked(false);
    leaveDetail();
    clear();
    setNumber(1);limit(blank);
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
                disabled={!ready}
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
  function textureButton(surface: "grid" | "featured", item: P) {
    const key = surface + ":" + item.id;
    const active = detailPreview === key;
    return <button type="button" className="galerie-texture-toggle"
      aria-pressed={active}
      aria-label={t("Detaliu de material|Детали материала") + ": " + t(item.title)}
      onClick={() => setDetailPreview((prev) => prev === key ? null : key)}>
      {t("Detaliu|Детали")}
    </button>;
  }
  function cardImage(src:string){
    const media=process.env.NEXT_PUBLIC_NOVA_MEDIA;
    const supplier=media && src.startsWith(media) && /^[a-f0-9-]+\.(?:webp|png|jpe?g)$/i.test(src.slice(media.length));
    if(!optimizeImages||offline||(!supplier&&!/^\/d?\d+\.webp$/.test(src)))return {};
    return {srcSet:[256,384,640,828].map(w=>"/_next/image?url="+encodeURIComponent(src)+"&w="+w+"&q=75 "+w+"w").join(", "),sizes:"(max-width:760px) 46vw, (max-width:1100px) 31vw, 340px"};
  }
  function cards(arr: P[]) {
    return (
      <div className="cards">
        {arr.map((a) => (
          <div className="card" key={a.id}>
            <div className="photo galerie-duo" data-detail={detailPreview === "grid:" + a.id}>
              <a
                href={link(a.id)+returnHash(a.id)}
                onClick={(e) => {
                  e.preventDefault();
                  go(a.id);
                }}
              >
                <img loading="lazy" decoding="async" {...cardImage(a.image)} src={a.image} alt={productSeo(a,lang).alt} />
                {a.detail && a.detail !== a.image && <img className="galerie-texture" loading="lazy" decoding="async" {...cardImage(a.detail)} src={a.detail} alt="" />}
              </a>
              {a.detail && a.detail !== a.image && textureButton("grid", a)}
              {price(a)<a.price && <span className="saving">−{money(a.price-price(a))}</span>}
              {tools(a)}
              <button
                className="peek"
                aria-label={t("Privire rapidă|Быстрый просмотр")}
                onClick={() => openQuick(a)}
              >
                <Eye size={18} />
                <span>{t("Privire rapidă|Быстрый просмотр")}</span>
              </button>
            </div>
            <button className="name" onClick={() => go(a.id)}>
              {t(a.title)}
            </button>
            <div className="nm-card-info">
              <span>{a.sizes.split(";")[0]} {t("cm|см")}</span>
              {a.sizes.includes(";") && <button className="nm-more-size" onClick={()=>openQuick(a)}>+{a.sizes.split(";").length-1} {t("dim.|разм.")}</button>}
              <small>{t(a.material)}</small>
            </div>
            {features(a).length>0 && <dl className="nm-highlights">{features(a).slice(0,2).map(f=><div key={f.name}><dt>{t(f.name)}</dt><dd>{t(f.value)}</dd></div>)}</dl>}
            {swatches(a)}
            {price(a) < a.price && <div className="nm-price-before"><span>{t("Preț anterior|Старая цена")}</span><del>{money(a.price)}</del></div>}
            <div className="row nm-card-purchase">
              <b>{money(price(a))}</b>
              <button
                className="green"
                aria-label={
                  configured(a)
                    ? t("Alege varianta|Выбрать вариант")
                    : t("Adaugă|Добавить")
                }
                disabled={a.stockCount === 0}
                onClick={() => (configured(a) ? openQuick(a) : add(a))}
              >
                {configured(a) ? <Plus size={18} /> : <ShoppingBag size={18} />}
                <span className="basket-caption">
                  {added?.item === a.id ? t("Adăugat ✓|Добавлено ✓") :
                    configured(a) ? t("Alege varianta|Выбрать вариант") : t("Adaugă în coș|В корзину")}
                </span>
              </button>
            </div>
            <small className="stock" data-stock={Math.sign(a.stockCount)}>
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
                  loading={menu ? "eager" : "lazy"}
                  width={160}
                  height={160}
                  src={
                    categoryArt[c.id] && c.menuImage === "/" + c.id + ".webp"
                      ? "/brand/categories/" + categoryArt[c.id] + ".webp"
                      : c.menuImage || all.find((a) => a.category === c.id)?.image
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
  const logo = <AnimatedLogo onClick={() => go(null)} />;
  const scope=useMemo(()=>filter.length?filter.map(n=>byId.get(n)!).filter(Boolean):all,[filter,byId,all]);
  const optionsByFacet=useMemo(()=>Object.fromEntries(facets.map(k=>[k,Array.from(new Set(scope.flatMap(x=>x[k].split(";"))))])) as Record<typeof facets[number],string[]>,[scope]);
  const attributes=useMemo(()=>scope.length&&scope.every(x=>x.category===scope[0].category)?featureOptions(scope):new Map<string,Set<string>>(),[scope]);
  const showFacets=filtersOpen||(!current&&!catalog&&filter.length>0)
  const countFor=useMemo(()=>showFacets&&!p?facetCounts(scope,limits,price,attributes.size>0):null,[showFacets,p,scope,limits,price,attributes])
  const fromDb=current && sort!=="relevance" && initialPage && limits===first.limits && number===first.number && sort===first.sort ? initialPage : undefined;
  const selected=useMemo(()=>fromDb?fromDb.ids.map(id=>byId.get(id)!).filter(Boolean):filter.length?listing(scope,limits,ranked&&sort==="relevance"?"":sort,price):[],[fromDb,byId,scope,filter,limits,sort,price,ranked]);
  const resultCount=fromDb?.count??selected.length;
  const last=Math.max(1,Math.ceil(resultCount/pageSize));
  const shown=Math.min(last,number);
  const categoryUrl=current?shopPath(lang,"c",current):"";
  const queryString=listingQuery(limits,sort,shown,ceiling);
  useEffect(()=>{
    if(!offline&&categoryUrl&&!p&&ready&&location.search!==queryString){
      const next=new URLSearchParams(queryString);
      new URLSearchParams(location.search).forEach((value,k)=>{
        if(!["page","min","max","sort",...facets].includes(k)&&!k.startsWith("f."))next.append(k,value);
      });
      history.replaceState(history.state,"",categoryUrl+(next.size?"?"+next:"")+location.hash);
    }
  },[categoryUrl,queryString,p,offline,ready]);
  function pages(count:number,n:number,offersOnly=false){
    const end=Math.ceil(count/pageSize);
    if(end<2)return null;
    const target=offersOnly?"offers":"results";
    const numbers=Array.from(new Set([1,n-1,n,n+1,end].filter(i=>i>=1&&i<=end)));
    return <div className="nm-pages" role="navigation" aria-label={offersOnly?t("Pagini oferte|Страницы акций"):t("Pagini produse|Страницы товаров")}>
      <span>{(n-1)*pageSize+1}–{Math.min(n*pageSize,count)} / {count}</span>
      {numbers.map((i,j)=><span key={i}>{i-numbers[j-1]>1&&"…"}
        {categoryUrl&&!offersOnly&&!offline?<a aria-current={i===n?"page":undefined} href={categoryUrl+listingQuery(limits,sort,i,ceiling)+"#results"}>{i}</a>:
        <button aria-current={i===n?"page":undefined} onClick={()=>{
          (offersOnly?setOfferPage:setNumber)(i);
          requestAnimationFrame(()=>document.getElementById(target)?.scrollIntoView());
        }}>{i}</button>}</span>)}
    </div>;
  }
  const inquiry=p?[t("Bună ziua! Îmi confirmați disponibilitatea și termenul de livrare pentru selecția mea?|Здравствуйте! Подскажите, пожалуйста, наличие и срок доставки выбранных товаров."),summary,ready&&!offline?location.origin+link(p.id):""].filter(Boolean).join("\n"):undefined;
  const roomTip = isBed
    ? "Măsoară locul pentru cadrul întreg, inclusiv tăblia. Confirmă separat dimensiunea saltelei și dacă somiera este inclusă.|Измерьте место под весь каркас с изголовьем. Уточните размер матраса и входит ли основание в комплект."
    : ({
      canapele:"Verifică lățimea ușilor și spațiul de trecere. Pentru un model extensibil, cere și dimensiunile în poziție deschisă.|Проверьте ширину дверей и прохода. Для раскладной модели уточните размеры в разложенном виде.",
      mese:"Măsoară spațiul cu scaunele trase. Confirmă câte scaune încap între picioarele mesei.|Измерьте место с отодвинутыми стульями. Уточните, сколько стульев поместится между ножками стола.",
      saltele:"Măsoară interiorul cadrului și verifică înălțimea recomandată pentru saltea.|Измерьте каркас изнутри и уточните рекомендуемую высоту матраса.",
      dulapuri:"Verifică înălțimea tavanului, plinta și spațiul pentru deschiderea ușilor și montaj.|Проверьте высоту потолка, плинтус и место для открывания дверей и сборки."
    } as Record<string,string>)[normalize(parentCategory?.title.split("|")[0] || "")] ||
    "Măsoară locul de instalare și cel mai îngust pasaj. Cere dimensiunile coletelor înainte de livrare.|Измерьте место установки и самый узкий проход. Уточните размеры упаковок до доставки.";
  function jumpToProductInfo(selector:string){
    const el=document.querySelector<HTMLElement>(selector);
    el?.focus({preventScroll:true});
    el?.scrollIntoView({block:"center"});
  }
  const sorting = <select
                aria-label={t("Sortare|Сортировка")}
                value={sort}
                onChange={(e) => {
                  setNumber(1);order(e.target.value);
                  if (!filter.length) set(every);
                }}
              >
                <option value="">{t("Ordine implicită|По умолчанию")}</option>
                <option value="relevance">{t("Relevanță|По релевантности")}</option>
                <option value="up">{t("Preț crescător|Сначала дешевле")}</option>
                <option value="down">{t("Preț descrescător|Сначала дороже")}</option>
              </select>;
  const bagSubtotal = panel === "bag" ? bag.reduce((sum,line)=>sum + price(get(line.id))*line.n, 0) : 0;
  const home = !catalog && !current && !filter.length && !company && !reading && !p;
  const shopCatalog = catalog && !p;
  const mobileHero = hero || all[0];
  const mobileReference = home && !offline && !!mobileHero;
  const mobileCard = (p: P) => ({ id:p.id,title:t(p.title),image:p.image,category:p.category,href:link(p.id),amount:money(price(p)) });
  const mobilePicks = mobileReference
    ? all.filter(p=>p.id!==mobileHero.id&&p.stockCount!==0).sort((a,b)=>Number([1,5].includes(b.id))-Number([1,5].includes(a.id))).slice(0,6).map(mobileCard)
    : [];
  const searchInput = useRef<HTMLInputElement>(null);
  function toggleMobileSearch() {
    if (panel === "find") { searchInput.current?.blur(); clear(); return; }
    flushSync(()=>show("find"));
    searchInput.current?.focus();
  }
  const catalogLink = offline ? "#results" : catalogPath(lang);
  const openAll = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if(!offline)return;
    event.preventDefault();
    list(every);
  };
  const showCatalog = () => {
    if(offline)list(every);
    else window.location.assign(catalogLink);
  };
  const recommendations = useMemo(() => {
    if (!defaultCampaign) return all.slice(0, 5);
    const picks = [0, 1, 3, 5, 6].map(id => byId.get(id)).filter((a): a is P => !!a && a.stockCount !== 0);
    for (const a of all) {
      if (picks.length >= 5) break;
      if (!picks.includes(a) && a.stockCount !== 0) picks.push(a);
    }
    return picks.length ? picks : all.slice(0, 5);
  }, [all, byId, defaultCampaign]);
  const { spotlight, roomPicks, moreModels } = useMemo(() => {
    const used = new Set(recommendations.map(item => item.id));
    const available = (item: P) => !used.has(item.id) && item.stockCount !== 0;
    const roomPicks = [1, 5].flatMap(id => {
      const item = byId.get(id);
      if (!item || !available(item)) return [];
      used.add(item.id);
      return [item];
    });
    const spotlight: P[] = [];
    const moreModels: P[] = [];
    for (const item of all) {
      if (!available(item)) continue;
      used.add(item.id);
      if (spotlight.length < 2) spotlight.push(item);
      else moreModels.push(item);
      if (moreModels.length === 4) break;
    }
    return { spotlight, roomPicks, moreModels };
  }, [all, byId, recommendations]);
  const rubyCategories = home && defaultCampaign && !offline
    ? cats.filter(c=>all.some(a=>a.category===c.id)) : [];
  const ruby = rubyCategories.some(c=>["Canapele","Paturi","Dulapuri","Mese"].includes(c.title.split("|")[0].trim()));
  const panels = ["Paturi","Dulapuri"].flatMap((title, i)=>{
    const c=rubyCategories.find(c=>c.title.split("|")[0].trim()===title);
    return c?[{c,src:i?"pearl":"bed"}]:[];
  });
  const demo = previewOnly
    ? t("Demo · Nu preluăm comenzi|Демо · Заказы не принимаются")
    : t(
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
            aria-label={ru ? "RO / RU · Română" : "RO / RU · Русский"}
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
      <header className="wrap" data-ruby={ruby && !offers.length} data-mobile-search={panel==="find"}>
        <div className="head">
          {!mobileReference&&logo}
          {mobileReference&&<>
            <a className="nm-mh-mark" href={link(null)} aria-label="NovaMobil.md"><img src="/brand/nova.svg" width={150} height={56} alt="NovaMobil.md" /></a>
            <button type="button" className="nm-mh-header-button nm-mh-search" aria-label={panel==="find"?t("Închide căutarea|Закрыть поиск"):t("Caută|Найти")} aria-controls="store-search" aria-expanded={panel==="find"} onClick={toggleMobileSearch}>
              {panel==="find"?<X size={19}/>:<Search size={19}/>}
            </button>
            <button type="button" className="nm-mh-header-button nm-mh-bag" aria-label={t("Coș|Корзина")+(actions[2][3]?" "+actions[2][3]:"")} onClick={()=>show("bag")}>
              <ShoppingBag size={19}/>{!!actions[2][3]&&<span>{actions[2][3]}</span>}
            </button>
          </>}
          {(shopCatalog||!!current&&!p)&&<button type="button" className="nm-catalog-mobile-bag" aria-label={t("Coș|Корзина")} onClick={()=>show("bag")}>
            <ShoppingBag size={19} aria-hidden="true"/>{!!actions[2][3]&&<span>{actions[2][3]}</span>}
          </button>}
          <button type="button" className="nm-app-menu" aria-label={t("Meniu categorii|Меню категорий")}
            aria-controls="store-catalog" aria-expanded={panel==="menu"} onClick={()=>{window.scrollTo(0,0);show(panel==="menu"?"":"menu");}}>
            <Menu size={21} aria-hidden="true"/>
          </button>
          <form
            className="find" id="store-search"
            onSubmit={(e) => {
              e.preventDefault();
              if (matches.length) {list(matches.map((a) => a.id));setRanked(true);order("relevance");}
              else show("find");
            }}
          >
            <input
              type="search"
              ref={searchInput}
              aria-label={t("Caută produse, culori sau dimensiuni|Поиск по названию, цвету или размеру")}
              placeholder={t("Mobilă, culori, dimensiuni…|Мебель, цвет, размер…")}
              enterKeyHint="search"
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
                {!matches.length && <div className="nm-empty-find">
                  <b>{t("Niciun rezultat|Ничего не найдено")}</b>
                  <p>{t("Încearcă doar tipul produsului sau dimensiunea.|Попробуйте указать только тип товара или размер.")}</p>
                  <button type="button" onClick={()=>show("contact")}><Phone size={17}/>{t("Cere ajutor la alegere|Помощь с выбором")}</button>
                </div>}
              </div>
            )}
          </form>
          <button className="contact" aria-label={t("Contacte|Контакты")+" "+contact.phone} onClick={() => show("contact")}>
            <Phone size={20} />
            <span>{contact.phone || t("Contacte|Связь")}</span>
          </button>
          {actions.map(([k, l, Icon, count]) => (
            <button
              key={k}
              className="action"
              aria-label={t(l) + ((count > 0 || k === "bag") ? " " + count : "")}
              onClick={() => show(k)}
            >
              <Icon />
              <span>{t(l)}</span>
              {(count > 0 || k === "bag") && <em>{count}</em>}
            </button>
          ))}
        </div>
        {(home||shopCatalog) && <nav className="nm-market-nav" aria-label={t("Catalog NovaMobil|Каталог NovaMobil")}>
          <a className="nm-all-link" href={catalogLink} aria-current={shopCatalog?"page":undefined} onClick={openAll}><LayoutGrid size={17}/>{t("Catalog|Каталог")}</a>
          {cats.filter(c=>all.some(a=>a.category===c.id)).slice(0,8).map(c=>
            <a key={c.id} href={offline?"#":shopPath(lang,"c",c)} onClick={offline?e=>{e.preventDefault();list(all.filter(a=>a.category===c.id).map(a=>a.id));}:undefined}>{t(c.title)}</a>)}
        </nav>}
        {!!current && (
        <nav ref={nav} className="galerie-nav" aria-label={t("Categorii mobilier|Категории мебели")}
          onPointerLeave={() => setNavHover(undefined)}>
          <button
            className="green"
            aria-controls="store-catalog" aria-expanded={panel === "menu"}
            onPointerEnter={() => setNavHover(undefined)}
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
                data-category={c.id}
                aria-current={current?.id === c.id ? "page" : undefined}
                onPointerEnter={(event) => {
                  if (event.pointerType !== "touch") setNavHover(c.id);
                }}
                onFocus={() => setNavFocus(c.id)}
                onBlur={() => setNavFocus(undefined)}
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
              style={{ color: "var(--ruby)" }}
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
          <span className="galerie-nav-line" aria-hidden="true" />
        </nav>
        )}
        {panel === "menu" && (
          <div className="catalog" id="store-catalog">
            <div className="row">
              <strong>{t("Categorii și modele|Категории и модели")}</strong>
              <button aria-label={t("Închide|Закрыть")} onClick={clear}>
                <X />
              </button>
            </div>
            <div className="nm-mega-desktop">
              <div className="nm-mega-sidebar" aria-label={t("Categorii principale|Основные категории")}>
                {cats.filter(c=>offline||all.some(a=>a.category===c.id)).map(c=>(
                  <button type="button" key={c.id}
                    className={"nm-mega-choice"+((megaCategory??cats.find(x=>all.some(a=>a.category===x.id))?.id)===c.id?" active":"")}
                    onMouseEnter={()=>setMegaCategory(c.id)}
                    onFocus={()=>setMegaCategory(c.id)}
                    onClick={()=>setMegaCategory(c.id)}>
                    <img src={categoryArt[c.id]&&c.menuImage==="/"+c.id+".webp"?"/brand/categories/"+categoryArt[c.id]+".webp":c.menuImage||all.find(a=>a.category===c.id)?.image} alt="" width={44} height={44}/>
                    <span>{t(c.title)}</span><ChevronRight size={16}/>
                  </button>
                ))}
              </div>
              <div className="nm-mega-content">
                {cats.filter(c=>offline||all.some(a=>a.category===c.id)).filter(c=>c.id===(megaCategory??cats.find(x=>all.some(a=>a.category===x.id))?.id)).map(c=>(
                  <div key={c.id} className="nm-mega-detail">
                    <div className="nm-mega-detail-heading">
                      <div><small>{t("Explorează colecția|Исследуйте коллекцию")}</small><h3>{t(c.title)}</h3></div>
                      <a href={offline?"#":shopPath(lang,"c",c)} onClick={e=>{if(offline){e.preventDefault();list(all.filter(a=>a.category===c.id).map(a=>a.id))}}}>{t("Vezi toate|Смотреть все")} <ArrowRight size={17}/></a>
                    </div>
                    <div className="nm-mega-subgrid">
                      {subs.filter(sub=>sub.category===c.id&&all.some(a=>a.category===c.id&&a.subcategory===sub.id)).map(sub=>(
                        <button key={sub.id} onClick={()=>list(all.filter(a=>a.category===c.id&&a.subcategory===sub.id).map(a=>a.id))}>
                          <span>{t(sub.title)}</span><ArrowRight size={15}/>
                        </button>
                      ))}
                    </div>
                    <div className="nm-mega-visual">
                      <img src={categoryArt[c.id]&&c.menuImage==="/"+c.id+".webp"?"/brand/categories/"+categoryArt[c.id]+".webp":c.menuImage||all.find(a=>a.category===c.id)?.image} alt="" loading="lazy"/>
                      <div><strong>{t("Găsește mobilierul potrivit|Найдите подходящую мебель")}</strong><span>{t("Modele, dimensiuni și prețuri într-un singur loc.|Модели, размеры и цены в одном месте.")}</span></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="nm-mega-mobile">{categories(true)}</div>
            {mobileReference&&<nav className="nm-mh-menu-links" aria-label={t("Scurtături|Быстрые ссылки")}>
              <a href={catalogLink}>{t("Tot catalogul|Весь каталог")}</a>
              <button onClick={()=>show("fav")}>{t("Favorite|Избранное")}</button>
              <button onClick={()=>show("cmp")}>{t("Compară|Сравнить")}</button>
              <button onClick={()=>go(id,ru?"ro":"ru")}>{ru?"Română":"Русский"}</button>
            </nav>}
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
        className="wrap salvie-storefront" data-mobile-reference={mobileReference} data-home={home} data-catalog={(!!current||shopCatalog)&&!p} data-catalog-index={shopCatalog} data-product={!!p}
        onClick={() => {
          if (["menu", "find"].includes(panel)) clear();
        }}
      >
        {mobileReference&&<MobileReferenceHome
          lang={ru?"ru":"ro"} featured={mobileCard(mobileHero)} products={mobilePicks} categories={cats}
          catalogUrl={catalogLink} demo={previewOnly?demo:undefined} onContact={()=>show("contact")} onFavorites={()=>show("fav")}
          onLanguage={()=>go(id,ru?"ro":"ru")}
        />}
        {reading?<Journal lang={lang} story={reading.story} zone={reading.zone} cats={cats.filter(c=>all.some(p=>p.category===c.id))}/>:company?<><Company section={company} lang={lang} contact={contact} preview={previewOnly}/>{company==="delivery"&&<Routes lang={lang} zones={data.deliveryZones}/>}</>:p ? (
          <>
            <div className="product-path">
              {returnQuery&&parentCategory?<a className="back nm-return" href={shopPath(lang,"c",parentCategory)+returnQuery+"#results"}><ChevronLeft/>{t("Înapoi la rezultate|К результатам")}</a>:<button className="back" onClick={() => go(null)}>
                <ChevronLeft />
                {t("Acasă|Главная")}
              </button>}
              {parentCategory && !offline && (
                <>
                  <span>/</span>
                  <a href={shopPath(lang, "c", parentCategory)+returnQuery+(returnQuery?"#results":"")}>
                    {t(parentCategory.title)}
                  </a>
                </>
              )}
              <span>/</span>
              <strong>{t(p.title)}</strong>
            </div>
            <div className="nm-ref-top">
              <a className="nm-ref-round" aria-label={t("Înapoi la catalog|Назад в каталог")}
                href={offline?link(null):returnQuery&&parentCategory?shopPath(lang,"c",parentCategory)+returnQuery+"#results":catalogPath(lang)}
                onClick={offline?event=>{event.preventDefault();go(null);}:undefined}><ChevronLeft size={20} aria-hidden="true"/></a>
              <a className="nm-ref-wordmark" href={link(null)} aria-label="NovaMobil.md"><img src="/brand/nova.svg" width={154} height={56} alt="NovaMobil.md" /></a>
              <button className="nm-ref-round" type="button" aria-label={t("Coș|Корзина")} onClick={()=>show("bag")}>
                <ShoppingBag size={19} aria-hidden="true"/>
                {!!actions[2][3]&&<span>{actions[2][3]}</span>}
              </button>
            </div>
            <div className="product">
              <ProductGallery key={p.id} product={p} index={pic} select={I} expand={()=>show("zoom")} ru={ru} hidden={panel==="zoom"} indicators controls={
                <div className="nm-ios-gallery-actions">
                  {previewOnly&&<span className="nm-ref-demo">Demo</span>}
                  <button className="nm-ios-round" type="button" aria-label={t("Favorite|Избранное")} aria-pressed={fav.includes(p.id)} disabled={!ready} onClick={()=>toggle("fav",p.id)}><Heart aria-hidden="true"/></button>
                </div>
              }/>
              <div className="details">
                {parentCategory && <span className="nm-pdp-category">{t(parentCategory.title)}<span className="nm-ref-kicker-extra"> · {t(p.material)}</span></span>}
                <div className="product-title">
                  <h1>{t(p.title)}</h1>
                </div>
                <div className="nm-price-stock">
                <div className="price-line">
                  <strong>{money(price(p))}</strong>
                  {price(p) < p.price && <del>{money(p.price)}</del>}
                </div>
                <p className="stock" data-stock={Math.sign(p.stockCount)}>
                  {p.stockCount >= 0
                    ? p.stockCount + " " + t("buc. în stoc|шт. в наличии")
                    : t(p.stock)}
                </p>
                </div>
                <p className="nm-pdp-summary">{t(p.material)} · {p.sizes.split(";")[size]} {t("cm|см")}</p>
                <div className="sr-only" aria-live="polite">
                  <span>{t("Dimensiuni|Размеры")}<b>{p.sizes.split(";")[size]} {t("cm|см")}</b></span>
                  <span>{t("Material|Материал")}<b>{t(p.material)}</b></span>
                  <span>{t("Culoare|Цвет")}<b>{t(p.colors.split(";")[color])}</b></span>
                </div>
                {choices(p)[0]}
                <section className="nm-ref-specs" aria-labelledby="nm-ref-spec-title">
                  <header><h2 id="nm-ref-spec-title">{t("Date esențiale|Главное о товаре")}</h2><span>{t("Pe scurt|Кратко")}</span></header>
                  <ul>
                    {([
                      [Ruler, p.sizes.split(";")[size] + " " + t("cm|см"), t("Dimensiuni|Размеры")],
                      [Layers, t(p.material), t("Material|Материал")],
                      [Palette, String(p.colors.split(";").length), t("Culori|Цвета")],
                      [LayoutGrid, String(p.sizes.split(";").length), t("Mărimi|Размеры на выбор")],
                    ] as const).map(([Icon,value,label])=><li key={label}><Icon size={17} aria-hidden="true"/><strong>{value}</strong><small>{label}</small></li>)}
                  </ul>
                </section>
                <button className="nm-ref-delivery" type="button" onClick={()=>jumpToProductInfo(".product .delivery-box input")}>
                  <i><Truck size={17} aria-hidden="true"/></i><span><b>{t("Livrare la tine acasă|Доставка на дом")}</b><small>{t("Verifică livrarea în localitatea ta|Уточните доставку в ваш населённый пункт")}</small></span>
                  <ChevronRight size={17} aria-hidden="true"/>
                </button>
                <button className="nm-ref-full-specs" type="button" onClick={()=>jumpToProductInfo(".specifications")}>
                  <List size={17} aria-hidden="true"/><b>{t("Toate caracteristicile|Все характеристики")}</b>
                  <span>{features(p).length+4}</span><ChevronRight size={17} aria-hidden="true"/>
                </button>
                {choices(p)[1]}
                <Finish key={p.id} p={p} t={t} all={all} link={link}/>
                <div className="nm-jump nm-product-utility">
                  {tools(p)}
                  <button onClick={()=>jumpToProductInfo(".product .delivery-box input")}>{t("Calculează livrarea|Рассчитать доставку")} <ArrowRight size={15}/></button>
                  <button onClick={()=>jumpToProductInfo(".specifications")}>{t("Caracteristici|Характеристики")} <ArrowRight size={15}/></button>
                </div>
                <Contents key={"contents"+p.id} p={p} t={t} bed={isBed}/>
                <details className="nm-measure" key={p.id}>
                  <summary>{t("Schiță și dimensiuni|Схема и размеры")}</summary>
                  <Plan p={p} size={size} t={t}/>
                  <p>{t(roomTip)}</p>
                </details>
                {isBed && (
                  <section className="bed-kit" aria-labelledby="kit-heading">
                    <h3 id="kit-heading">
                      {t("Pat + saltea|Кровать и матрас")}
                    </h3>
                    {matchesForBed.length > 0 ? (
                      <>
                        <p>
                          {t(
                            "Dimensiunile declarate coincid. Confirmăm cu furnizorul dacă salteaua se potrivește și dacă patul o include deja.|Размеры совпадают. Уточним у поставщика совместимость и входит ли матрас в комплект.",
                          )}
                        </p>
                        <label>
                          {t("Saltea suplimentară|Дополнительный матрас")}
                          <select
                            className="kit-select"
                            value={extra ? extraId : ""}
                            onChange={(e) => {
                              setExtraId(e.target.value);
                              setExtraColor(0);
                            }}
                          >
                            <option value="">
                              {t(
                                "Fără saltea suplimentară|Без дополнительного матраса",
                              )}
                            </option>
                            {matchesForBed.map(({ item }) => (
                              <option key={item.id} value={item.id}>
                                {t(item.title)} · +{money(price(item))}
                              </option>
                            ))}
                          </select>
                        </label>
                        {extra && (
                          <>
                            <div className="kit-detail">
                              <img
                                alt=""
                                src={extra.item.image}
                                width="76"
                                height="76"
                              />
                              <div>
                                <b>{t(extra.item.title)}</b>
                                <small>
                                  {extra.item.sizes.split(";")[extra.index]} cm
                                  · {t(extra.item.material)}
                                </small>
                                <small>
                                  {extra.item.stockCount < 0
                                    ? t(extra.item.stock)
                                    : t("În stoc|В наличии")}
                                </small>
                              </div>
                            </div>
                            <label>
                              {t("Culoarea saltelei|Цвет матраса")}
                              <select
                                className="kit-color"
                                value={fabricIndex}
                                onChange={(e) =>
                                  setExtraColor(Number(e.target.value))
                                }
                              >
                                {fabric.map((x, i) => (
                                  <option key={i} value={i}>
                                    {t(x)}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <div className="kit-total" aria-live="polite">
                              <span>
                                {money(price(p))} + {money(price(extra.item))}
                              </span>
                              <strong>
                                {t("Total fără livrare|Итого без доставки")} ·{" "}
                                {money(total)}
                              </strong>
                            </div>
                            {extraFull && (
                              <p role="status">
                                {t(
                                  "Ai atins limita pentru saltea. Verifică numărul de bucăți din coș.|Достигнут лимит для матраса. Проверьте количество в корзине.",
                                )}
                              </p>
                            )}
                          </>
                        )}
                      </>
                    ) : (
                      <p>
                        {t(
                          "Nu am găsit o saltea cu aceste dimensiuni. Cere o ofertă pentru mărimea selectată.|Нет матраса такого размера. Оставьте заявку на подбор.",
                        )}
                      </p>
                    )}
                    <button className="kit-quote" onClick={() => show("quote")}>
                      {t("Cere o ofertă pentru set|Запросить цену комплекта")}
                      <ArrowRight size={16} />
                    </button>
                  </section>
                )}
                {atLimit(p, size, color) && (
                  <p role="status">
                    {p.stockCount === 0
                      ? t("Indisponibil|Нет в наличии")
                      : t(
                          "Ai atins limita pentru acest produs.|Достигнут лимит для этого товара.",
                        )}
                  </p>
                )}
                <button
                  className="green buy"
                  disabled={!ready || extraFull || atLimit(p, size, color)}
                  onClick={() => add(p, size, color, true)}
                >
                  {added?.item === p.id ? <Check aria-hidden="true" /> : <ShoppingBag />}
                  <span>
                    {added?.item === p.id ? t("Adăugat|Добавлено") : extra
                      ? t("Adaugă setul|Взять комплект")
                      : t("Adaugă în coș|В корзину")}
                  </span>
                  <b>{money(total)}</b>
                </button>
                {!offline&&!previewOnly&&ready&&p.stockCount!==0&&<CallRequest key={summary} summary={summary} id={p.id} t={t}/>}
                <Delivery zones={data.deliveryZones??[]} value={destination} change={setDestination} total={total} ru={ru}/>
                {!isBed && (
                  <button className="kit-quote" onClick={() => show("quote")}>
                    {t("Solicită o ofertă|Оставить заявку")}
                    <ArrowUpRight size={16} />
                  </button>
                )}
                <ContactLinks phone={contact.phone} message={inquiry}/>
                <button className="call-link" onClick={() => show("contact")}>
                  <Phone />
                  {t("Solicită consultanță|Получить консультацию")}
                </button>
              </div>
            </div>
            <div className="nm-mobile-purchase" role="region" aria-label={t("Comandă produsul|Заказать товар")}>
              <div className="nm-mobile-purchase-price" data-extra={!!extra}>
                <small>{t("Preț total|Итого")}</small>
                <strong>{money(total)}</strong>
              </div>
              <motion.button type="button" className="nm-ios-secondary" aria-label={t("Favorite|Избранное")}
                aria-pressed={fav.includes(p.id)} disabled={!ready} onClick={()=>toggle("fav",p.id)}
                whileTap={reduceMotion?undefined:{scale:0.94}} transition={{duration:.15}}>
                <Heart size={19} aria-hidden="true"/>
              </motion.button>
              <motion.button type="button" className="nm-ios-buy" disabled={!ready || extraFull || atLimit(p,size,color)}
                onClick={()=>add(p,size,color,true)} whileTap={reduceMotion?undefined:{scale:0.975}} transition={{duration:.15}}>
                {added?.item===p.id?<Check size={18}/>:<ShoppingBag size={18}/>}
                <span>{added?.item===p.id?t("Adăugat|Добавлено"):extra?t("Adaugă setul|Добавить комплект"):t("Adaugă în coș|В корзину")}</span>
                <b>· {money(total)}</b>
              </motion.button>
            </div>
            {ready&&<Sales {...salesProps} primary={[{item:p,index:size,tone:color},...(extra?[{...extra,tone:fabricIndex}]:[])]}/>}
            <ProductSpecs key={p.id} product={p} ru={ru} size={size} color={color} demo={previewOnly}/>
            {!offline&&parentCategory&&<StoryLinks lang={lang} category={parentCategory}/>}
            <h2>{t("Produse similare|Похожие товары")}</h2>
            {cards(
              all
                .filter((a) => a.id !== id)
                .sort(
                  (a, b) =>
                    Number(b.category === p.category) -
                      Number(a.category === p.category) ||
                    Number(b.material === p.material) -
                      Number(a.material === p.material),
                )
                .slice(0, 4),
            )}
          </>
        ) : (
          <>
            {!current && !shopCatalog && !filter.length && (
              <>
                <div className="nm-home-lead"><HomeCategoryRail openCatalog={showCatalog} cats={cats.filter(c=>all.some(a=>a.category===c.id))} lang={lang} offline={offline} open={id=>list(all.filter(a=>a.category===id).map(a=>a.id))}/>
                <div className="salvie-front" data-ruby={ruby} data-featured={false}>
                {ruby && <nav className="ruby-list" aria-label={t("Catalog de mobilier|Каталог мебели")}>
                  <button className="ruby-trigger" aria-controls="store-catalog" aria-expanded={panel==="menu"} onClick={e=>{
                    e.stopPropagation();show(panel==="menu"?"":"menu");
                  }}><Menu />{t("Catalog|Каталог")}</button>
                  <div className="category-shortcuts">
                  {rubyCategories.slice(0,10).map(c=>{
                    const Icon=[Sofa,BedDouble,Layers,DoorOpen,House,Table,Armchair,Tv,Baby,LampDesk][c.id]||LayoutGrid;
                    return <a key={c.id} href={shopPath(lang,"c",c)}><Icon size={19}/><span>{t(c.title)}</span><ChevronRight size={15}/></a>
                  })}
                  </div>
                </nav>}
                {defaultCampaign ? <HomeCampaign lang={lang} offline={offline} cats={cats.filter(c=>all.some(a=>a.category===c.id))} open={id=>list(all.filter(a=>a.category===id).map(a=>a.id))}/> : hero && (
                  <section className="hero" aria-label={t("Vitrina NovaMobil|Витрина NovaMobil")}>
                    <article>
                      <small>
                        {t(
                          cats.find((c) => c.id === hero.category)?.title ||
                            "NovaMobil",
                        )}{" "}

                      </small>
                      <h1>{page === 0 && hero.id === 0 ? <>
                        {t("Acasă,|Дома,")} <em>{t("în stilul tău.|в твоём стиле.")}</em>
                      </> : t(banner.title)}</h1>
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
                    <a className="hero-photo" href={link(hero.id)} onClick={e=>{
                      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey) return;
                      e.preventDefault();
                      go(hero.id);
                    }}>
                    <img
                      className="galerie-reveal"
                      key={hero.id}
                      fetchPriority="high"
                      src={hero.image}
                      alt={t(hero.title)}
                    />
                    </a>
                    {banners.length>1 && <div className="campaign-tabs">
                      {banners.map((entry,i)=><button key={i} aria-label={t(entry.title)} aria-pressed={i===page} onClick={()=>slide(i)}><span/></button>)}
                    </div>}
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
                {ruby && panels.length>0 && <div className="ruby-panels">
                  {panels.map(({c,src})=><a key={c.id} href={shopPath(lang,"c",c)}>
                    <img src={"/brand/campaign/"+src+".webp"} alt="" />
                    <span>{t(c.title)}<ArrowRight size={24}/></span>
                  </a>)}
                </div>}
                </div>
                </div>
                <section className="nm-hyper-offer" aria-label={t("Oferte NovaMobil|Предложения NovaMobil")}>
                  <div><small>{t("DESCOPERĂ NOVAMOBIL|ОТКРОЙТЕ NOVAMOBIL")}</small><strong>{t("Un cămin pe gustul tău.|Дом в вашем стиле.")}</strong><span>{t("Canapele, paturi, mese și multe alte idei pentru acasă.|Диваны, кровати, столы и другие идеи для дома.")}</span></div>
                  <button onClick={()=>{list(every);document.getElementById("results")?.scrollIntoView({behavior:"smooth"});}}>{t("Explorează produsele|Смотреть товары")} <ArrowRight size={18}/></button>
                </section>
              </>
            )}
            {shopCatalog && (
              <section className="nm-index-header" aria-labelledby="catalog-title">
                <h1 id="catalog-title">{t("Catalog de mobilă|Каталог мебели")}</h1>
                <HomeCategoryRail openCatalog={reset} cats={cats.filter(c=>all.some(a=>a.category===c.id))} lang={lang} offline={offline} open={id=>list(all.filter(a=>a.category===id).map(a=>a.id))}/>
              </section>
            )}
            {current && (
              <div className="nm-category">
                <nav className="nm-category-tabs" aria-label={t("Categorii de mobilier|Категории мебели")}>
                  {[current, ...cats.filter(c => c.id !== current.id && all.some(a => a.category === c.id))].map(c =>
                    <a key={c.id} href={shopPath(lang,"c",c)} aria-current={c.id===current.id?"page":undefined}
                      onClick={offline?event=>{event.preventDefault();list(all.filter(a=>a.category===c.id).map(a=>a.id));}:undefined}>{t(c.title)}</a>
                  )}
                </nav>
                <div className="nm-category-summary">
                  <button onClick={()=>go(null)}>{t("Acasă|Главная")}</button> <span aria-hidden="true">/</span> {t("Catalog|Каталог")}
                  <h1 className="category-heading">{t(current.title)}</h1>
                  <div className="nm-buy-tip">{t(([
                    "Compară adâncimea șezutului și spațiul de dormit.|Сравните глубину сиденья и размер спального места.",
                    "Verifică dimensiunea saltelei și dacă somiera este inclusă.|Уточните размер матраса и входит ли основание в комплект.",
                    "Alege după fermitate, înălțime și tipul de susținere.|Учитывайте жёсткость, высоту и тип поддержки.",
                    "Măsoară înălțimea camerei și spațiul pentru deschiderea ușilor.|Измерьте высоту комнаты и место для открывания дверей.",
                    "Compară piesele incluse în fiecare set.|Сравните состав каждого гарнитура.",
                    "Lasă loc pentru scaune și măsoară masa și în poziție extinsă.|Оставьте место для стульев и учтите длину разложенного стола.",
                    "Verifică înălțimea șezutului în raport cu blatul mesei.|Сравните высоту сиденья с высотой стола.",
                    "Verifică spațiul pentru televizor și cabluri.|Проверьте место для телевизора и кабелей.",
                    "Verifică vârsta recomandată și sistemele de fixare.|Уточните рекомендуемый возраст и тип креплений.",
                    "Măsoară zona de lucru și spațiul pentru scaun.|Измерьте рабочую зону и место для кресла."
                  ][["canapele","paturi","saltele","dulapuri","dormitoare","mese","scaune","living","mobila pentru copii","mobila pentru oficiu"].indexOf(normalize(current.title.split("|")[0]))]) || "")}</div>
                  {scope.length>0 && <p>{t("Modele|Модели")} · {scope.length} <b>{scope.length>1 && t("De la |От ")}{money(Math.min(...scope.map(price)))}</b></p>}
                </div>
                {scope[0] && <img src={categoryArt[current.id]&&current.menuImage==="/"+current.id+".webp"?"/brand/categories/"+categoryArt[current.id]+".webp":current.menuImage||scope[0].image} alt=""/>}
              </div>
            )}
            <div id="results" className="row">
              {current || shopCatalog ? <button className="nm-filter-switch" aria-expanded={filtersOpen} aria-controls="shop-filters" onClick={()=>toggleFilters(!filtersOpen)}>
                <SlidersHorizontal size={18}/>{t("Filtre și sortare|Фильтры и сортировка")}
              </button> : <h2>
                {filter.length
                  ? t("Selecția ta|Ваш выбор")
                  : t("Selecția NovaMobil|Выбор NovaMobil")}
              </h2>}
              {!current && !shopCatalog && !filter.length && (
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
              {(current||shopCatalog) && <label className="nm-order">{t("Sortare|Сортировка")}{sorting}</label>}
              {filter.length > 0 && (shopCatalog ? active || sort || filter.length!==every.length : !current || active || sort) && (
                <button onClick={reset}>
                  <X />
                  {t("Resetare|Сброс")}
                </button>
              )}
            </div>
            <div
              id="shop-filters"
              className="filters"
              hidden={!showFacets}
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
                    {optionsByFacet[k].map((v) => (
                      <option value={v} key={v} disabled={limits[k]!==v && countFor?.(k,v)===0}>
                        {t(v)}{i===0?t(" cm| см"):""}{countFor?" ("+countFor(k,v)+")":""}
                      </option>
                    ))}
                  </select>
                );
              })}
              {Array.from(attributes,([key,values])=>(
                <select key={key} className="feature-filter" aria-label={t(key)} value={limits.attributes[key]||""}
                  onChange={e=>apply({attributes:{...limits.attributes,[key]:e.target.value}})}>
                  <option value="">{t(key)}</option>
                  {Array.from(values,v=><option key={v} value={v} disabled={limits.attributes[key]!==v && countFor?.("f."+key,v)===0}>{t(key)} · {t(v)}{countFor?" ("+countFor("f."+key,v)+")":""}</option>)}
                </select>
              ))}
              {!current && !shopCatalog && sorting}
            </div>
            {current&&sort==="relevance"&&<p className="nm-order-note">{t("Mai întâi produsele în stoc, apoi cele de confirmat, la final cele indisponibile.|Сначала товары в наличии, затем с уточнением наличия и в конце отсутствующие.")}</p>}
            {filter.length > 0 && (
              <div className="nm-applied">
                {(limits.min>0||limits.max<ceiling)&&<button onClick={()=>apply({min:0,max:ceiling})}>{limits.min} – {money(limits.max)} <X size={15}/></button>}
                {facets.map(k=>limits[k] && <button key={k} onClick={()=>apply({[k]:""})}>{t(limits[k])} <X size={15}/></button>)}
                {Object.entries(limits.attributes).map(([k,v])=>v && <button key={k} onClick={()=>apply({attributes:{...limits.attributes,[k]:""}})}>{t(k)} · {t(v)} <X size={15}/></button>)}
              </div>
            )}
            {filter.length > 0 && (
              <p className="total" aria-live="polite">
                {t("Rezultate|Результаты")} · {resultCount}{" "}
                {active && !resultCount && (
                  <button onClick={() => limit(blank)}>
                    {t("Șterge filtrele|Очистить фильтры")}
                  </button>
                )}
              </p>
            )}
            {cards(fromDb ? selected : filter.length ? selected.slice((shown-1)*pageSize,shown*pageSize) : recommendations)}
            {!!filter.length&&pages(resultCount,shown)}
            {!shopCatalog && <a className="more" href={catalogLink} onClick={openAll}>
              {t("Toate produsele|Все товары")}
              <ArrowRight />
            </a>}
            {!current && !shopCatalog && !filter.length && (
              <>
                {spotlight.length > 0 && (
                  <section className="salvie-featured" aria-labelledby="salvie-featured-title">
                    <h2 id="salvie-featured-title">{t("În prim-plan|В центре внимания")}</h2>
                    <div className="salvie-featured-grid">
                      {spotlight.map(item => (
                        <div className="salvie-featured-card galerie-duo"
                          data-detail={detailPreview === "featured:" + item.id} key={item.id}>
                          <a className="salvie-featured-image" href={link(item.id)} onClick={event => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                            event.preventDefault();
                            go(item.id);
                          }}>
                            <img src={item.image} alt={t(item.title)} loading="lazy" />
                            {item.detail && item.detail !== item.image &&
                              <img className="galerie-texture" src={item.detail} alt="" loading="lazy" />}
                          </a>
                          {item.detail && item.detail !== item.image && textureButton("featured", item)}
                          <button className="salvie-favorite" type="button"
                            aria-pressed={fav.includes(item.id)}
                            aria-label={t("Favorite|Избранное") + ": " + t(item.title)}
                            onClick={() => toggle("fav", item.id)}>
                            <Heart size={17} aria-hidden="true" />
                          </button>
                          <div className="salvie-featured-info">
                            <small>{t(cats.find(c => c.id === item.category)?.title || "")}</small>
                            <a href={link(item.id)} onClick={event => {
                              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                              event.preventDefault();
                              go(item.id);
                            }}>{t(item.title)}</a>
                            <span>{item.sizes.split(";")[0]} {t("cm|см")} · {t(item.material)}</span>
                            {features(item).slice(0,1).map(f=><span key={f.name}>{t(f.name)} · {t(f.value)}</span>)}
                            <b>{money(price(item))}</b>
                          </div>
                        </div>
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
                {all.length > 0 && (
                  <form className="budget-picker" onSubmit={event => {
                    event.preventDefault();
                    if (!hits) return;
                    list(pool.map(a => a.id));
                    setNumber(1);limit({...blank, max:cap});
                  }}>
                    <h2>{t("Cât vrei să cheltuiești?|На какую сумму вы рассчитываете?")}</h2>
                    <label>{t("Categorie|Категория")}
                      <select value={pick} onChange={e=>pickCategory(e.target.value)}>
                        <option value="">{t("Toate categoriile|Все категории")}</option>
                        {cats.filter(c=>all.some(a=>a.category===c.id)).map(c=>
                          <option key={c.id} value={c.id}>{t(c.title)}</option>)}
                      </select>
                    </label>
                    <label>{t("Buget maxim, MDL|Бюджет до, MDL")}
                      <input inputMode="numeric" maxLength={9} value={pickerBudget}
                        placeholder={t("Fără limită|Без ограничений")}
                        onChange={e=>{const v=e.target.value.replace(/\s/g,"");if(/^\d*$/.test(v))setBudget(v)}}/>
                    </label>
                    <button className="green" disabled={!hits}>
                      <span aria-live="polite">{t("Vezi produse|Показать товары")} ({hits})</span>
                      <ArrowRight size={18}/>
                    </button>
                    {!hits && pool.length>0 && <div role="status">
                      {t("Prețurile încep de la|Цены от")} {money(Math.min(...pool.map(price)))}.{" "}
                      <button type="button" onClick={()=>setBudget("")}>{t("Elimină limita|Снять ограничение")}</button>
                    </div>}
                  </form>
                )}
                {roomPicks.length > 0 && (
                  <div className="promos">
                    {roomPicks.map(item => promo(item, cats.find(c => c.id === item.category)?.title || ""))}
                  </div>
                )}
              <section className="advice">
                <div>
                  <h2>{t("Ai măsurat spațiul?|Знаете размеры комнаты?")}</h2>
                  <p>
                    {t(
                      "Spune-ne ce piesă cauți, cât loc ai și în ce buget vrei să te încadrezi.|Расскажите, какая мебель нужна, сколько места есть и на какой бюджет вы рассчитываете.",
                    )}
                  </p>
                </div>
                <button className="green" onClick={() => show("quote")}>
                  {t("Solicită o ofertă|Оставить заявку")}
                  <ArrowUpRight size={18} />
                </button>
              </section>
              </>
            )}
            {!shopCatalog && <>
            {offers.length > 0 && (
              <div id="offers">
                <div className="nm-offer-intro"><h2>{filter.length?t("Oferte din tot magazinul|Акции всего магазина"):t("Oferte speciale|Специальные предложения")}</h2>
                <span>{t("Economisești până la|Экономия до")} {money(Math.max(...offers.map(a=>a.price-price(a))))}</span></div>
                {cards(offers.slice((offerPage-1)*pageSize,offerPage*pageSize))}
                {pages(offers.length,offerPage,true)}
              </div>
            )}
            <h2 className={filter.length?"nm-explore":""}>{filter.length?t("Explorează și alte camere|Другие комнаты"):t("Colecții pe camere|Коллекции по комнатам")}</h2>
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
                    <img loading="lazy" src={group[0].image} alt="" />
                    {t(v)}
                  </button>
                ) : null;
              })}
            </div>
            {!filter.length && !current && moreModels.length > 0 && <>
              <h2>{t("Mai multe modele|Другие модели")}</h2>
              {cards(moreModels)}
            </>}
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
            {!current && !filter.length && (
              <RoomSets all={all} t={t} money={money} price={price} dimension={dimension}
                category={a=>normalize(cats.find(c=>c.id===a.category)?.title.split("|")[0]||"")}
                open={n=>go(n)} blocked={parts=>!buildBag(parts)} add={addParts}/>
            )}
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
                <button className="emerald-action" onClick={() => group([0, 5, 6, 7])}>
                  {t("Vezi piesele|Подобрать мебель")}
                  <ArrowRight />
                </button>
              </div>
            </section>
            {!offline&&<StoryLinks lang={lang} category={current}/>}
            {recent.some((n) => get(n)) && (
              <>
                <h2>{t("Vizualizate recent|Вы недавно смотрели")}</h2>
                {cards(recent.map(get).filter(Boolean))}
              </>
            )}
            </>}
          </>
        )}
        {!reading && !p && !current && !shopCatalog && <div className="shop-help">
          <button onClick={()=>show("cmp")}><ChartNoAxesColumn/><span><b>{t("Compară modelele|Сравните модели")}</b>{t("Dimensiuni, materiale și prețuri|Размеры, материалы и цены")}</span></button>
          <button onClick={()=>show("fav")}><Heart/><span><b>{t("Revino la favorite|Вернитесь к избранному")}</b>{t("Produsele salvate pe acest dispozitiv|Сохранено на этом устройстве")}</span></button>
          <button className="emerald-action" onClick={()=>show("quote")}><Phone/><span><b>{t("Cere o ofertă|Запросите предложение")}</b>{t("Spune-ne ce dimensiuni cauți|Укажите нужные размеры")}</span></button>
        </div>}
        <button className="shipping" onClick={() => show("info")}>
          <Truck />
          {t(
            "Livrare în Moldova · Estimează costul pe pagina produsului|Доставка по Молдове · Расчёт на странице товара",
          )}
          <ArrowRight />
        </button>
      </main>
      <nav className="mobileNav" aria-label={t("Navigare principală|Основная навигация")}>
        <motion.button whileTap={reduceMotion?undefined:{scale:0.94}} transition={{duration:0.15}} aria-current={home?"page":undefined} onClick={() => go(null)}>
          <Home />
          {t("Acasă|Главная")}
        </motion.button>
        <motion.a className="nm-catalog-tab" href={catalogLink} onClick={openAll}
          whileTap={reduceMotion?undefined:{scale:0.94}} transition={{duration:0.15}}
          aria-current={shopCatalog||!!current&&!p?"page":undefined}>
          <LayoutGrid />
          {t("Catalog|Каталог")}
        </motion.a>
        {actions.map(([k, l, Icon, count]) => (
          <motion.button key={k} whileTap={reduceMotion?undefined:{scale:0.94}} transition={{duration:0.15}} aria-current={panel===k?"page":undefined} onClick={() => show(k)}>
            <Icon />
            {t(l)}
            {count > 0 && <em>{count}</em>}
          </motion.button>
        ))}
      </nav>
      <footer className="shop-footer">
        <div className="wrap row">
          <a className="nm-footer-brand" href={link(null)} aria-label="NovaMobil.md"><img src="/brand/nova.svg" width={150} height={58} alt="NovaMobil.md" /></a>
          <button onClick={() => show("info")}>
            {t("Livrare și montaj|Доставка и сборка")}
          </button>
          {offline?<button onClick={()=>show("contact")}>{t("Contacte|Контакты")}</button>:<a href={companyPath("contacts",lang)}>{t("Contacte|Контакты")}</a>}
          {offline?<button onClick={() => show("privacy")}>
            {t("Confidențialitate|Конфиденциальность")}
          </button>:<a href={companyPath("privacy",lang)}>{t("Confidențialitate|Конфиденциальность")}</a>}
        </div>
        <div className="wrap footlinks">
          <div>
            <strong>{t("Mobilă|Мебель")}</strong>
            {cats
              .filter((c) => all.some((a) => a.category === c.id))
              .map((c) =>
                offline ? (
                  <button key={c.id} onClick={() => group([c.id])}>
                    {t(c.title)}
                  </button>
                ) : (
                  <a key={c.id} href={shopPath(lang, "c", c)}>
                    {t(c.title)}
                  </a>
                ),
              )}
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
            <strong>{t("Asistență|Помощь")}</strong>
            {!offline&&<a href={blogPath(lang)}>Blog</a>}
            {!offline&&keys.filter(k=>["contacts","about","suppliers"].includes(k)).map(k=><a key={k} href={companyPath(k,lang)}>{sections[k].title[+ru]}</a>)}
            <ContactLinks phone={contact.phone} message={inquiry}/>
            {contact.email && (
              <a href={"mailto:" + contact.email}>{contact.email}</a>
            )}
            <button className="emerald-action" onClick={() => show("quote")}>
              {t("Solicită o ofertă|Оставить заявку")}
              <ArrowUpRight size={18} />
            </button>
            <button onClick={() => show("info")}>
              {t("Costul livrării|Стоимость доставки")}
            </button>
          </div>
        </div>
        {!offline&&<nav className="wrap nm-guide-links" aria-label={t("Ghid de cumpărături|Помощь покупателю")}>{(["order","delivery","payment","returns","faq","terms","privacy"] as const).map(k=><a key={k} href={companyPath(k,lang)}>{sections[k].title[+ru]}</a>)}</nav>}
        <div className="wrap legal">
          <small>© NovaMobil.md</small>
          <button onClick={()=>window.scrollTo(0,0)}>{t("Sus în pagină|Наверх")} ↑</button>
          <small>{demo}</small>
          <div>
            <Analytics lang={lang} productId={id} enabled={!offline && !previewOnly} />
            <button onClick={() => go(id, ru ? "ro" : "ru")}>RO / RU</button>
          </div>
        </div>
      </footer>
      {panel && !["menu", "find"].includes(panel) && (
        <div className="overlay" onClick={clear}>
          <aside
            className={panel==="cmp"?"compare-panel":panel==="bag"?"bag-panel":undefined}
            aria-labelledby="store-panel-title"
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
            <h2 id="store-panel-title">
              {t(
                actions.find((a) => a[0] === panel)?.[1] ||
                  (
                    {
                      quote: "Ofertă personalizată|Персональное предложение",
                      zoom: "Galerie|Галерея",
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
                  {sample.sizes.split(";")[quickSize]} {t("cm|см")} ·{" "}
                  {t(sample.material)}
                </p>
                {features(sample).length>0 && <dl className="nm-highlights">{features(sample).slice(0,2).map(f=><div key={f.name}><dt>{t(f.name)}</dt><dd>{t(f.value)}</dd></div>)}</dl>}
                {choices(sample, true)}
                <h3>{money(price(sample))}</h3>
                {atLimit(sample, quickSize, quickColor) && (
                  <p role="status">
                    {sample.stockCount === 0
                      ? t("Indisponibil|Нет в наличии")
                      : t(
                          "Ai atins limita pentru acest produs.|Достигнут лимит для этого товара.",
                        )}
                  </p>
                )}
                <button
                  className="green"
                  disabled={atLimit(sample, quickSize, quickColor)}
                  onClick={() => add(sample, quickSize, quickColor)}
                >
                  {t("Adaugă în coș|В корзину")}
                </button>
                <button onClick={() => go(sample.id)}>
                  {t("Vezi produsul|Открыть товар")}
                  <ArrowRight />
                </button>
              </div>
            )}
            {panel==="zoom"&&p&&<ProductGallery product={p} index={pic} select={I} ru={ru} full/>}
            {panel==="contact"&&<><ContactLinks phone={contact.phone} message={inquiry}/>{!offline&&<a href={companyPath("contacts",lang)}>{t("Toate contactele|Все контакты")} →</a>}</>}
            {panel === "contact" && contact.email && (
              <a href={"mailto:" + contact.email}>{contact.email}</a>
            )}
            {panel === "quote" &&
              (previewOnly ? <p>{demo}</p> : offline ? (
                <p>
                  {t(
                    "Cererile sunt disponibile online.|Заявки доступны онлайн.",
                  )}
                </p>
              ) : (
                <ContactForm
                  lang={lang}
                  productId={id}
                  quote={
                    isBed
                      ? [
                          t("Solicit pat și saltea|Нужны кровать и матрас"),
                          summary,
                          !extra
                            ? t(
                                "Saltea de selectat. Totalul afișat include doar patul.|Матрас нужно подобрать. Указана только цена кровати.",
                              )
                            : "",
                        ]
                          .filter(Boolean)
                          .join("\n")
                      : summary
                  }
                />
              ))}
            {panel === "contact" && !offline && !previewOnly && (
              <ContactForm lang={lang} productId={id} />
            )}
            {panel === "privacy" &&
              t(
                "Statistica anonimă se activează doar cu acordul tău. Datele din formular sunt folosite exclusiv pentru a răspunde solicitării.|Анонимная статистика включается только с вашего согласия. Данные формы используются только для ответа на запрос.",
              )}
            {panel === "info" &&
              t(
                "Alege localitatea, etajul și montajul pe pagina produsului sau în coș. Confirmăm telefonic tarifele și termenul de livrare.|Выберите населённый пункт, этаж и сборку в карточке товара или корзине. Тарифы и срок доставки уточним по телефону.",
              )}
            {panel==="info"&&!offline&&<a className="nm-more" href={companyPath("delivery",lang)}>{t("Detalii despre livrare și montaj|Подробнее о доставке и сборке")} →</a>}
            {panel==="cmp"&&<>
              {sharedComparison!==null&&<p className="compare-shared">{t("Comparație primită prin link. Lista ta rămâne salvată separat.|Сравнение по ссылке. Ваш список сохранён отдельно.")} <button onClick={()=>setSharedComparison(null)}>{t("Lista mea|Мой список")}</button></p>}
              <Comparison key={sharedComparison===null?"local":"shared"} all={all} products={(sharedComparison??cmp).map(get).filter(Boolean)}
                fav={fav} t={t} money={money} price={price} clean={clean} lang={lang} offline={offline}
                category={a=>cats.find(c=>c.id===a.category)?.title||"—"}
                open={n=>go(n)} choose={a=>openQuick(a)} like={n=>toggle("fav",n)}
                toggle={n=>sharedComparison===null?toggle("cmp",n):setSharedComparison(sharedComparison.includes(n)?sharedComparison.filter(x=>x!==n):[n,...sharedComparison])}/>
            </>}
            {panel === "fav" && (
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
                          toggle("fav", a.id)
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
                <div className="galerie-cart-status" role="status" aria-atomic="true">
                  {added && bag.length > 0 && <p key={added.key} className="galerie-added">
                    <Check size={17} aria-hidden="true" /> {t("Adăugat în coș|Добавлено в корзину")}
                  </p>}
                </div>
                {!bag.length && (note?<p className="checkout-result" role="status">{note}</p>:<div className="bag-empty"><ShoppingBag size={32}/><p>{t("Coșul este gol|Корзина пуста")}</p><button className="bag-back" onClick={clear}>{t("Înapoi la magazin|Вернуться в магазин")}</button></div>)}
                {bag.length >= 30 && (
                  <p role="status">
                    {t(
                      "Maximum 30 de variante pe comandă. Elimină o variantă înainte de a adăuga alta.|Максимум 30 вариантов в заказе. Удалите один, чтобы добавить другой.",
                    )}
                  </p>
                )}
                <CartLines bag={bag} get={get} build={buildBag} price={price} money={money} lang={lang} offline={offline}
                  commit={next=>{N("");setAdded(null);save(current=>({...current,bag:next}))}}/>
                {!!bag.length && (
                  <>
                    {checkSizes&&<p role="status" className="nm-fit-warning">{t("Verifică dimensiunile dacă sunt pentru același set.|Проверьте размеры, если это один комплект.")} {t("Pat|Кровать")} {bedLines[0].size} · {t("Saltea|Матрас")} {mattressLines[0].size}</p>}
                    <div className="bag-summary" aria-live="polite" aria-atomic="true">
                      <span>{t("Produse|Товары")} ({bag.reduce((sum, line) => sum + line.n, 0)})</span>
                      <strong>{money(bagSubtotal)}</strong>
                      <small>{t("Livrarea și montajul se calculează separat.|Доставка и сборка рассчитываются отдельно.")}</small>
                    </div>
                    {!offline && <button className="green bag-next" type="button" onClick={event => {
                      const city = event.currentTarget.closest("aside")?.querySelector<HTMLInputElement>(".nm-delivery input[name=city]");
                      city?.focus({preventScroll:true});
                      city?.scrollIntoView({block:"center"});
                    }}>
                      {previewOnly ? t("Calculează livrarea|Рассчитать доставку") : t("Continuă la comandă|Перейти к оформлению")}
                      <ArrowRight size={18}/>
                    </button>}
                    <button type="button" className="bag-back" onClick={clear}>{t("Continuă cumpărăturile|Продолжить покупки")}</button>
                    <Sales {...salesProps}/>
                    {previewOnly ? <><Delivery zones={data.deliveryZones??[]} value={destination} change={setDestination} total={bagSubtotal} ru={ru}/><p role="status">{demo}</p></> : <CheckoutForm zones={data.deliveryZones??[]} destination={destination} change={setDestination}
                      cart={bag}
                      estimatedTotal={bagSubtotal}
                      lang={lang}
                      onComplete={receipt=>{
                        N(receipt);setDestination(initialDestination);
                        save((current) => ({ ...current, bag: [] }))
                      }}
                    />}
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
