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
  const [amount, budget] = useState("");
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
        {props.t("Mobilează camera în bugetul tău|Подберите мебель по бюджету")}
      </h2>
      <div className="room-limit">
        <label>
          {props.t("Buget pentru mobilier (MDL)|Бюджет на мебель (MDL)")}
          <input
            inputMode="numeric"
            placeholder="15 000"
            value={amount}
            onChange={(e) => {
              const n = e.target.value.replace(/\s/g, "");
              if (/^\d{0,9}$/.test(n)) budget(n);
            }}
          />
        </label>
        {[10000, 15000, 20000].map((n) => (
          <button
            key={n}
            aria-pressed={Number(amount) === n}
            onClick={() => budget(String(n))}
          >
            {props.money(n)}
          </button>
        ))}
        {amount && (
          <button onClick={() => budget("")}>
            {props.t("Fără limită|Без лимита")}
          </button>
        )}
      </div>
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
      <SetPicker
        limit={amount === "" ? null : Number(amount)}
        key={current.id}
        {...props}
        {...current}
      />
    </section>
  );
}
function SetPicker({
  limit,
  lists,
  id,
  t,
  money,
  price,
  open,
  dimension,
  blocked,
  add,
}: Props & { limit: number | null; lists: Item[][]; id: number }) {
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
  const selected: Part[] = [];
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
    selected[i] = { item, index, tone, qty };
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
  const cost = (set: Part[]) =>
    set.reduce((sum, p) => sum + price(p.item) * (p.qty ?? 1), 0);
  const total = cost(parts);
  const left = (limit ?? total) - total;
  function suggest() {
    if (!ready || limit === null) return;
    // Keep quantities and sleeping dimensions. Prefer current variants on ties.
    const proposal: Part[] = [];
    for (const [i, original] of selected.entries()) {
      if (!original?.qty) continue;
      let best: Part | undefined;
      for (const item of [original.item, ...lists[i]]) {
        if (best && price(item) >= price(best.item)) continue;
        const index =
          item === original.item
            ? original.index
            : sleeping && i < 2
              ? item.sizes
                  .split(";")
                  .findIndex((s) => target !== null && dimension(s) === target)
              : 0;
        if (index < 0) continue;
        const candidate = {
          item,
          index,
          tone: item === original.item ? original.tone : 0,
          qty: original.qty,
        };
        if (!blocked([candidate])) best = candidate;
      }
      if (!best) return;
      proposal.push(best);
    }
    if (blocked(proposal) || (!full && cost(proposal) >= total)) return;
    return proposal;
  }
  const proposal = suggest();
  const chairs =
    limit !== null && id === 1
      ? Array.from({ length: 10 }, (_, i) => 10 - i).find((qty) => {
          const set = [parts[0], { ...parts[1], qty }];
          return cost(set) <= limit && !blocked(set);
        })
      : undefined;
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
        {limit !== null && ready && (
          <div className="room-balance">
            <b role="status">
              {left >= 0
                ? t("Buget rămas|Осталось")
                : t("Peste buget|Сверх бюджета")}{" "}
              · {money(Math.abs(left))}
            </b>
            <progress
              aria-label={t("Buget utilizat|Использовано")}
              value={Math.min(total, limit || 1)}
              max={limit || 1}
            />
            {chairs && chairs !== parts[1].qty && (
              <button onClick={() => update(1, { qty: chairs })}>
                {t("Aplică numărul maxim de scaune|Выбрать максимум стульев")} (
                {chairs}) ·{" "}
                {money(price(parts[0].item) + chairs * price(parts[1].item))}
              </button>
            )}
            {proposal && (
              <button
                onClick={() =>
                  set(
                    Object.fromEntries(
                      proposal.map(({ item, index, tone, qty }, i) => [
                        i,
                        { product: item.id, index, tone, qty },
                      ]),
                    ),
                  )
                }
              >
                {t("Alege alternativa|Выбрать другой комплект")} ·{" "}
                {proposal.map((p) => t(p.item.title)).join(" + ")} ·{" "}
                {money(cost(proposal))}
              </button>
            )}
            {left < 0 && !chairs && (!proposal || cost(proposal) > limit) && (
              <span>
                {t(
                  "Ajustează selecția sau mărește bugetul.|Измените выбор или увеличьте бюджет.",
                )}
              </span>
            )}
          </div>
        )}
        {ready && <div className="nm-pack" aria-live="polite">
          <b>{t("Setul tău|Ваш комплект")} · {parts.reduce((n,p)=>n+(p.qty??1),0)} {t("buc.|шт.")}</b>
          {parts.map(({item,qty=1})=><div key={item.id}><span>{qty} × {t(item.title)}</span><strong>{money(qty*price(item))}</strong></div>)}
        </div>}
        <div className="set-buy">
          <div>
            <small>
              {t("Set fără livrare și montaj|Комплект без доставки и сборки")}
            </small>
            <strong>{ready ? money(total) : "—"}</strong>
          </div>
          <button
            className="green"
            disabled={!ready || full || left < 0}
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
