"use client";
import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { items } from "./data";
type Item = (typeof items)[number];
export type Part = { item: Item; index: number; tone: number; qty?: number };
type Props = {
  all: Item[];
  category: (item: Item) => string;
  dimension: (s: string) => string | null;
  t: (s: string) => string;
  price: (a: Item) => number;
  money: (n: number) => string;
  blocked: (parts: Part[]) => boolean;
  add: (parts: Part[]) => void;
  open: (id: number) => void;
};
const configs = [
  ["Dormitor|Спальня", "paturi", "saltele", "noptiere"],
  ["Sufragerie|Столовая", "mese", "scaune"],
  ["Living|Гостиная", "canapele", "living"],
];
export default function RoomSets(props: Props) {
  const [room, setRoom] = useState(0);
  const groups = new Map<string, Item[]>();
  for (const a of props.all) {
    if (a.stockCount === 0 || !a.colors || !a.sizes) continue;
    const key = props.category(a);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  const options = configs
    .map(([label, ...keys], id) => ({
      label,
      id,
      lists: keys.map((k) => groups.get(k) || []),
    }))
    .filter((x) => x.lists[0].length && x.lists[1].length);
  const current = options.find((x) => x.id === room) || options[0];
  if (!current) return null;
  return (
    <section className="room-shop" id="room-shop">
      <h2>
        {props.t("Cumpără camera completă|Соберите комплект для комнаты")}
      </h2>
      <div className="room-tabs">
        {options.map((o) => (
          <button
            key={o.id}
            aria-pressed={current.id === o.id}
            onClick={() => setRoom(o.id)}
          >
            {props.t(o.label)}
          </button>
        ))}
      </div>
      <SetPicker key={current.id} {...props} {...current} />
    </section>
  );
}
function SetPicker({
  lists,
  id,
  t,
  money,
  price,
  open,
  dimension,
  blocked,
  add,
}: Props & { lists: Item[][]; id: number }) {
  const [choices, set] = useState<
    Record<
      number,
      { product?: number; index?: number; tone?: number; qty?: number }
    >
  >({});
  const update = (i: number, v: (typeof choices)[number]) =>
    set({ ...choices, [i]: { ...choices[i], ...v } });
  const sleeping = id === 0;
  const primary =
    lists[0].find((a) => a.id === choices[0]?.product) || lists[0][0];
  const baseSize = primary.sizes.split(";")[choices[0]?.index ?? 0];
  const target = dimension(baseSize);
  const parts: Part[] = [];
  const rows = lists.map((group, i) => {
    if (!group.length) return null;
    const locked = sleeping && i === 1;
    const match = (a: Item) =>
      a.sizes
        .split(";")
        .findIndex((s) => target !== null && dimension(s) === target);
    const available = locked ? group.filter((a) => match(a) >= 0) : group;
    if (!available.length)
      return (
        <p key={i} role="status">
          {t(
            "Nu am găsit o saltea cu aceste dimensiuni. Alege altă mărime sau alt pat.|Матраса такого размера нет. Выберите другой размер или кровать.",
          )}
        </p>
      );
    const c = choices[i] || {};
    const item = available.find((a) => a.id === c.product) || available[0];
    const index = locked ? match(item) : (c.index ?? 0);
    const tone = item.colors.split(";")[c.tone ?? 0] ? (c.tone ?? 0) : 0;
    const max = Math.min(
      i === 2 ? 2 : 10,
      item.stockCount < 0 ? 10 : item.stockCount,
    );
    const qty = Math.min(
      max,
      c.qty ?? (id === 1 && i === 1 ? 4 : i === 2 ? 0 : 1),
    );
    if (qty) parts.push({ item, index, tone, qty });
    const name = t(item.title);
    return (
      <div className="set-item" key={i}>
        <button onClick={() => open(item.id)}>
          <img loading="lazy" src={item.image} alt={name} />
        </button>
        <div>
          {available.length > 1 ? (
            <select
              aria-label={t("Model|Модель") + " " + (i + 1)}
              value={item.id}
              onChange={(e) =>
                update(i, { product: +e.target.value, index: 0, tone: 0 })
              }
            >
              {available.map((a) => (
                <option key={a.id} value={a.id}>
                  {t(a.title)}
                </option>
              ))}
            </select>
          ) : (
            <button onClick={() => open(item.id)}>
              <b>{name}</b>
            </button>
          )}
          <div className="set-variants">
            <select
              aria-label={name + " · cm"}
              disabled={locked}
              value={index}
              onChange={(e) => update(i, { index: +e.target.value })}
            >
              {item.sizes.split(";").map((s, k) => (
                <option key={k} value={k}>
                  {s} cm
                </option>
              ))}
            </select>
            <select
              aria-label={name + " · " + t("Culoare|Цвет")}
              value={tone}
              onChange={(e) => update(i, { tone: +e.target.value })}
            >
              {item.colors.split(";").map((s, k) => (
                <option key={k} value={k}>
                  {t(s)}
                </option>
              ))}
            </select>
            {((id === 1 && i === 1) || i === 2) && (
              <select
                aria-label={name + " · " + t("Cantitate|Количество")}
                value={qty}
                onChange={(e) => update(i, { qty: +e.target.value })}
              >
                {Array.from({ length: max + 1 }, (_, k) => k)
                  .filter((k) => k || i === 2)
                  .map((k) => (
                    <option key={k} value={k}>
                      {k} {t("buc.|шт.")}
                    </option>
                  ))}
              </select>
            )}
          </div>
          <small>
            {qty} × {money(price(item))} ·{" "}
            {item.stockCount < 0
              ? t(item.stock)
              : t("Stoc|Остаток") + " " + item.stockCount}
          </small>
        </div>
      </div>
    );
  });
  const ready = parts.some((p) => lists[1].includes(p.item));
  const full = ready && blocked(parts);
  return (
    <div className="set-layout">
      <img
        loading="lazy"
        className="set-scene"
        src={primary.image}
        alt={t(primary.title)}
      />
      <div className="set-options">
        {rows}
        {sleeping && (
          <small>
            {t(
              "Salteaua este selectată după dimensiuni. Confirmă compatibilitatea înainte de comandă.|Матрас подобран по размеру. Уточните совместимость перед заказом.",
            )}
          </small>
        )}
        {full && (
          <p role="status">
            {t(
              "Verifică stocul și cantitățile din coș.|Проверьте остатки и количество в корзине.",
            )}
          </p>
        )}
        <div className="set-buy">
          <div>
            <small>{t("Total fără livrare|Итого без доставки")}</small>
            <strong>
              {ready
                ? money(
                    parts.reduce(
                      (sum, p) => sum + price(p.item) * (p.qty ?? 1),
                      0,
                    ),
                  )
                : "—"}
            </strong>
          </div>
          <button
            className="green"
            disabled={!ready || full}
            onClick={() => add(parts)}
          >
            <ShoppingBag size={18} />
            {t("Adaugă setul|Добавить комплект")}
          </button>
        </div>
      </div>
    </div>
  );
}
