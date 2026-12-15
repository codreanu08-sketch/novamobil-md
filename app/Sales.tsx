"use client";
import { useState } from "react";
import { recommend, type Product } from "./lib/sales";
import type { Part } from "./RoomSets";
type Line = { id: number; size: string; color: string; n: number };
type Props = {
  all: Product[];
  bag: Line[];
  primary?: Part[];
  category: (a: Product) => string;
  price: (p: Product) => number;
  dim: (s: string) => string | null;
  money: (n: number) => string;
  t: (s: string) => string;
  go: (id: number) => void;
  build: (parts: Part[], base: Line[]) => Line[] | null;
  commit: (next: Line[]) => void;
};
export function Sales(props: Props) {
  const { all, bag, primary, category, price, dim, t } = props;
  const cart = !primary;
  const seen = new Set([
    ...bag.map((x) => x.id),
    ...(primary || []).map((x) => x.item.id),
  ]);
  const sources = primary
    ? [
        {
          item: primary[0].item,
          size: primary[0].item.sizes.split(";")[primary[0].index],
          line: undefined,
        },
      ]
    : bag.map((line) => ({
        item: all.find((p) => p.id === line.id)!,
        size: line.size,
        line,
      }));
  const suggestions = [];
  for (const { item, size, line } of sources) {
    if (!item) continue;
    for (const rec of recommend(
      item,
      size,
      all,
      category,
      price,
      dim,
      seen,
      cart,
    )) {
      if (rec.upgrade && suggestions.some((x) => x.rec.upgrade)) continue;
      if (!rec.upgrade && bag.length >= 30) continue;
      seen.add(rec.item.id);
      suggestions.push({ rec, source: item, line });
      if (suggestions.length >= (cart ? 2 : 4)) break;
    }
    if (suggestions.length >= (cart ? 2 : 4)) break;
  }
  if (!suggestions.length) return null;
  return (
    <section className="sales">
      <h3>
        {cart
          ? t("Opțiuni pentru coș|Дополните заказ")
          : t("Idei pentru alegerea ta|Варианты для вас")}
      </h3>
      <div className="sale-grid">
        {suggestions.map((x) => (
          <Suggestion
            key={[
              x.source.id,
              x.rec.item.id,
              x.rec.index,
              x.line?.color,
              x.line?.size,
            ].join(":")}
            {...props}
            {...x}
          />
        ))}
      </div>
    </section>
  );
}
function Suggestion({
  rec,
  category,
  source,
  line,
  t,
  price,
  bag,
  go,
  build,
  commit,
  primary,
  money,
}: Props & {
  rec: ReturnType<typeof recommend>[number];
  source: Product;
  line?: Line;
}) {
  const { item, upgrade, locked } = rec;
  const [index, resize] = useState(rec.index),
    [tone, tint] = useState(0);
  const [count, setCount] = useState(1);
  const reverse =
    !!primary &&
    !upgrade &&
    category(source) === "scaune" &&
    category(item) === "mese";
  const counted = reverse ? source : item;
  const chairs = category(counted) === "scaune";
  const selectedSize = reverse ? primary![0].index : index;
  const selectedTone = reverse ? primary![0].tone : tone;
  const available = bag.filter((x) => x.id === counted.id);
  const inStock =
    counted.stockCount < 0
      ? 10
      : counted.stockCount - available.reduce((n, x) => n + x.n, 0);
  const already =
    available.find(
      (x) =>
        x.size === counted.sizes.split(";")[selectedSize] &&
        x.color === counted.colors.split(";")[selectedTone],
    )?.n ?? 0;
  const max = Math.max(0, Math.min(10 - already, inStock));
  const amount = Math.min(count, Math.max(1, max));
  const qty = upgrade && line ? line.n : reverse ? 1 : amount;
  const base = upgrade && line ? bag.filter((x) => x !== line) : bag;
  const parts = [
    ...(primary && !upgrade
      ? reverse
        ? [{ ...primary[0], qty: amount }]
        : primary
      : []),
    { item, index, tone, qty },
  ];
  const updated = build(parts, base);
  const subtotal = parts.reduce(
    (sum, x) => sum + price(x.item) * (x.qty ?? 1),
    0,
  );
  const delta = (price(item) - price(source)) * qty;
  const name = t(item.title);
  const label = upgrade
    ? t("Alternativă pentru|Альтернатива для")
    : t("Alături de|В дополнение к");
  return (
    <div className="sale-item" data-upgrade={upgrade}>
      <small>
        {label} {t(source.title)}
        {upgrade && (
          <b>
            {" "}
            · +{money(delta)}
            {qty > 1 ? " (" + qty + " ×)" : ""}
          </b>
        )}
      </small>
      <div className="sale-info">
        <button onClick={() => go(item.id)}>
          <img loading="lazy" src={item.image} alt={name} />
        </button>
        <div>
          <button onClick={() => go(item.id)}>{name}</button>
          <b>{money(price(item))}</b>
          <small>
            {t(item.material)} ·{" "}
            {item.stockCount < 0
              ? t(item.stock)
              : t("Stoc|Остаток") + " " + item.stockCount}
          </small>
        </div>
      </div>
      {upgrade && !line ? (
        <button className="sale-action" onClick={() => go(item.id)}>
          {t("Vezi alternativa|Посмотреть вариант")} →
        </button>
      ) : (
        <>
          <div className="sale-fields">
            <select
              aria-label={name + " · cm"}
              value={index}
              disabled={locked}
              onChange={(e) => resize(+e.target.value)}
            >
              {item.sizes.split(";").map((s, i) => (
                <option key={i} value={i}>
                  {s} cm
                </option>
              ))}
            </select>
            <select
              aria-label={name + " · " + t("Culoare|Цвет")}
              value={tone}
              onChange={(e) => tint(+e.target.value)}
            >
              {item.colors.split(";").map((s, i) => (
                <option key={i} value={i}>
                  {t(s)}
                </option>
              ))}
            </select>
          </div>
          {!upgrade && max > 0 && (
            <div className="sale-quantity">
              <b>
                {chairs
                  ? t("Număr de scaune|Количество стульев")
                  : t("Cantitate|Количество")}
              </b>
              <div className="sale-step">
                <button
                  type="button"
                  disabled={amount <= 1}
                  aria-label={t("Scade cantitatea|Уменьшить количество")}
                  onClick={() => setCount(amount - 1)}
                >
                  −
                </button>
                <output aria-live="polite">{amount}</output>
                <button
                  type="button"
                  disabled={amount >= max}
                  aria-label={t("Crește cantitatea|Увеличить количество")}
                  onClick={() => setCount(amount + 1)}
                >
                  +
                </button>
              </div>
              {chairs && max >= 2 && (
                <div className="sale-presets">
                  {[2, 4, 6, 8]
                    .filter((n) => n <= max)
                    .map((n) => (
                      <button
                        type="button"
                        aria-pressed={amount === n}
                        key={n}
                        onClick={() => setCount(n)}
                      >
                        {n}
                      </button>
                    ))}
                </div>
              )}
              <span>
                {amount} × {money(price(counted))} ={" "}
                <b>{money(amount * price(counted))}</b>
              </span>
            </div>
          )}
          {locked && (
            <small>
              {t(
                "Aceeași dimensiune. Confirmă compatibilitatea.|Размер совпадает. Уточните совместимость.",
              )}
            </small>
          )}
          {primary && (
            <small>
              {parts
                .map(
                  (x) =>
                    ((x.qty ?? 1) > 1 ? x.qty + " × " : "") + t(x.item.title),
                )
                .join(" + ")}
            </small>
          )}
          <button
            className="sale-action"
            disabled={!updated}
            onClick={() => updated && commit(updated)}
          >
            {!updated
              ? t("Verifică stocul și coșul|Проверьте остаток и корзину")
              : upgrade
                ? t("Înlocuiește|Заменить") +
                  " " +
                  t(source.title) +
                  " · +" +
                  money(delta)
                : (primary
                    ? t("Adaugă setul|Добавить комплект")
                    : t("Adaugă|Добавить")) +
                  " · " +
                  money(subtotal)}
          </button>
        </>
      )}
    </div>
  );
}
export function CallRequest({
  summary,
  id,
  t,
}: {
  summary: string;
  id: number;
  t: Props["t"];
}) {
  const [busy, wait] = useState(false),
    [status, notify] = useState("");
  return (
    <details className="call-request">
      <summary>
        {t("Vreau să comand prin telefon|Хочу заказать по телефону")}
      </summary>
      {status === "sent" ? (
        <p role="status">
          {t(
            "Cerere trimisă. Comanda se confirmă telefonic.|Заявка отправлена. Заказ подтверждается по телефону.",
          )}
        </p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const data = new FormData(e.currentTarget);
            const phone = String(data.get("phone")).replace(/[\s()-]/g, "");
            if (!/^\+?\d{8,15}$/.test(phone)) {
              notify(t("Verifică numărul.|Проверьте номер."));
              return;
            }
            wait(true);
            try {
              const r = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  phone,
                  name: "Solicitare telefonică",
                  consent: data.has("consent"),
                  website: data.get("website"),
                  message:
                    t("Comandă prin telefon|Заказ по телефону") +
                    "\n" +
                    summary,
                  productId: id,
                }),
              });
              if (!r.ok) throw Error();
              notify("sent");
            } catch {
              notify(
                t(
                  "Cererea nu a fost trimisă. Reîncearcă.|Заявка не отправлена. Повторите попытку.",
                ),
              );
            } finally {
              wait(false);
            }
          }}
        >
          <p>{summary}</p>
          <input type="hidden" name="website" />
          <label>
            {t("Telefon|Телефон")}
            <input
              required
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="+373"
              maxLength={30}
            />
          </label>
          <label>
            <input required type="checkbox" name="consent" />{" "}
            {t(
              "Accept să fiu contactat pentru această solicitare.|Согласен на звонок по этой заявке.",
            )}
          </label>
          <button className="green" disabled={busy}>
            {busy ? "…" : t("Solicită apelul|Заказать звонок")}
          </button>
          <span role="status">{status}</span>
        </form>
      )}
    </details>
  );
}
