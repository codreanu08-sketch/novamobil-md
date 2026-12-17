"use client";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2, Bookmark, Link2 } from "lucide-react";
import type { items } from "./data";
import type { Part } from "./RoomSets";
import styles from "./CartLines.module.css";
type Product = (typeof items)[number];
type Line = { id: number; size: string; color: string; n: number };
type Props = {
  bag: Line[];
  get: (id: number) => Product;
  build: (parts: Part[], base?: Line[]) => Line[] | null;
  commit: (lines: Line[]) => void;
  price: (p: Product) => number;
  money: (n: number) => string;
  lang: string;
  offline?: boolean;
};
const storageKey = "nova.savedCart.v1";
function encode(lines: Line[]) {
  return JSON.stringify(lines.map((x) => [x.id, x.size, x.color, x.n]));
}
function read(raw: string, get: Props["get"]): Part[] | null {
  try {
    if (raw.length > 32000) return null;
    const value = JSON.parse(raw);
    if (!Array.isArray(value) || !value.length || value.length > 30)
      return null;
    const parts: Part[] = [];
    for (const row of value) {
      if (!Array.isArray(row) || row.length !== 4) return null;
      const [id, size, color, qty] = row;
      const item = Number.isSafeInteger(id) && get(id);
      if (!item || !Number.isInteger(qty) || qty < 1 || qty > 10) return null;
      const index = item.sizes.split(";").indexOf(size),
        tone = item.colors.split(";").indexOf(color);
      if (index < 0 || tone < 0) return null;
      parts.push({ item, index, tone, qty });
    }
    return parts;
  } catch {
    return null;
  }
}
export default function CartLines({
  bag,
  get,
  build,
  price,
  money,
  commit,
  lang,
  offline,
}: Props) {
  const t = (s: string) => s.split("|")[+(lang === "ru")] || s.split("|")[0];
  const [saved, setSaved] = useState(""),
    [shared, setShared] = useState(""),
    [message, say] = useState(""),
    [manual, copy] = useState("");
  useEffect(() => {
    try {
      setSaved(localStorage.getItem(storageKey) || "");
    } catch {}
    const receive = () => {
      if (!offline && location.hash.startsWith("#cart=")) {
        try {
          setShared(decodeURIComponent(location.hash.slice(6)) || "-");
        } catch {
          setShared("-");
        }
        history.replaceState(
          history.state,
          "",
          location.pathname + location.search,
        );
      }
    };
    receive();
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, [offline]);
  useEffect(() => copy(""), [bag]);
  const error = t(
    "Verifică stocul și limitele de 10 bucăți pe variantă și 30 de variante pe coș.|Проверьте наличие и лимиты: 10 единиц на вариант и 30 вариантов на корзину.",
  );
  function update(lines: Line[] | null) {
    if (!lines) {
      say(error);
      return;
    }
    copy("");
    say("");
    commit(lines);
  }
  function save(raw: string) {
    try {
      if (raw) localStorage.setItem(storageKey, raw);
      else localStorage.removeItem(storageKey);
      setSaved(raw);
      say(
        raw
          ? t(
              "Copie salvată în acest browser.|Копия сохранена в этом браузере.",
            )
          : "",
      );
    } catch {
      say(
        t(
          "Salvarea locală nu este disponibilă.|Локальное сохранение недоступно.",
        ),
      );
    }
  }
  async function share() {
    const url =
      location.origin + "/" + lang + "#cart=" + encodeURIComponent(encode(bag));
    try {
      await navigator.clipboard.writeText(url);
      say(
        t(
          "Link copiat. Include doar produsele, variantele și cantitățile.|Ссылка скопирована. В ней только товары, варианты и количество.",
        ),
      );
    } catch {
      copy(url);
      say(t("Copiază linkul de mai jos.|Скопируйте ссылку ниже."));
    }
  }
  function preview(raw: string, incoming: boolean) {
    if (!raw) return null;
    const parts = read(raw, get);
    const lines = parts && build(parts, []);
    const merged = parts && build(parts, bag);
    const dismiss = () => (incoming ? setShared("") : save(""));
    return (
      <details className={styles.preview} open={incoming || undefined}>
        <summary>
          {incoming
            ? t("Coș primit|Полученная корзина")
            : t("Coș salvat|Сохранённая корзина")}
        </summary>
        {lines ? (
          <>
            {lines.map((x, i) => (
              <p key={i}>
                {x.n} × {t(get(x.id).title)} · {x.size} · {t(x.color)} ·{" "}
                {money(price(get(x.id)) * x.n)}
              </p>
            ))}
            <b>
              {t("Subtotal la prețurile actuale|По текущим ценам")} ·{" "}
              {money(lines.reduce((s, x) => s + price(get(x.id)) * x.n, 0))}
            </b>
            {!merged && <p>{error}</p>}
            <button
              type="button"
              disabled={!merged}
              onClick={() => {
                if (merged) {
                  update(merged);
                  if (incoming) setShared("");
                  say(t("Selecția a fost adăugată.|Подборка добавлена."));
                }
              }}
            >
              {t("Adaugă la coșul actual|Добавить в текущую корзину")}
            </button>
          </>
        ) : (
          <p>
            {t(
              "Selecția nu mai este disponibilă integral. Coșul actual a rămas neschimbat.|Подборка доступна не полностью. Текущая корзина не изменена.",
            )}
          </p>
        )}
        <button type="button" onClick={dismiss}>
          {incoming ? t("Închide|Закрыть") : t("Șterge copia|Удалить копию")}
        </button>
      </details>
    );
  }
  return (
    <div className={styles.cart}>
      {preview(shared, true)}
      {preview(saved, false)}
      {bag.map((x, i) => {
        const p = get(x.id),
          sizes = p.sizes.split(";"),
          colors = p.colors.split(";");
        function edit(size: string, color: string) {
          const other = bag.filter((_, j) => i !== j);
          const next = build(
            [
              {
                item: p,
                index: sizes.indexOf(size),
                tone: colors.indexOf(color),
                qty: x.n,
              },
            ],
            other,
          );
          if (next && next.length > other.length)
            next.splice(i, 0, next.pop()!);
          update(next);
        }
        const plus = build(
          [
            {
              item: p,
              index: sizes.indexOf(x.size),
              tone: colors.indexOf(x.color),
            },
          ],
          bag,
        );
        return (
          <article className={"line " + styles.row} key={i}>
            <img src={p.image} alt="" width={88} height={88} />
            <div className={styles.info}>
              <strong>{t(p.title)}</strong>
              <div className={styles.fields}>
                <label>
                  {t("Dimensiune|Размер")}
                  <select
                    value={x.size}
                    onChange={(e) => edit(e.target.value, x.color)}
                  >
                    {sizes.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Culoare|Цвет")}
                  <select
                    value={x.color}
                    onChange={(e) => edit(x.size, e.target.value)}
                  >
                    {colors.map((v) => (
                      <option key={v} value={v}>
                        {t(v)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className={styles.controls}>
                <button
                  aria-label={t("Micșorează cantitatea|Уменьшить количество")}
                  disabled={x.n <= 1}
                  onClick={() =>
                    update(
                      bag.map((y, j) => (j === i ? { ...y, n: y.n - 1 } : y)),
                    )
                  }
                >
                  <Minus size={16} />
                </button>
                <b>{x.n}</b>
                <button
                  aria-label={t("Mărește cantitatea|Увеличить количество")}
                  disabled={!plus}
                  onClick={() => update(plus)}
                >
                  <Plus size={16} />
                </button>
                <button
                  aria-label={t("Elimină produsul|Удалить товар")}
                  onClick={() => update(bag.filter((_, j) => i !== j))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
              <div>
                {x.n > 1 && (
                  <small>
                    {x.n} × {money(price(p))}
                  </small>
                )}
                <b>{money(price(p) * x.n)}</b>
              </div>
            </div>
          </article>
        );
      })}
      {!!bag.length && (
        <div className={styles.actions}>
          <button onClick={() => save(encode(bag))}>
            <Bookmark size={16} />
            {saved
              ? t("Înlocuiește copia|Заменить копию")
              : t("Salvează pentru mai târziu|Сохранить на потом")}
          </button>
          {!offline && (
            <button onClick={share}>
              <Link2 size={16} />
              {t("Copiază linkul|Копировать ссылку")}
            </button>
          )}
        </div>
      )}
      <div role="status">{message}</div>
      {manual && (
        <input
          readOnly
          aria-label={t("Link coș|Ссылка на корзину")}
          value={manual}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}
