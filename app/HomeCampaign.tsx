import { useState, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shopPath } from "./paths";
import styles from "./HomeCampaign.module.css";
const slides = [
  [
    "sofa",
    "Canapele",
    "Canapele|Диваны",
    "Colțar cu șezlong|Угловой диван с оттоманкой",
    "Canapea de colț verde cu șezlong|Зелёный угловой диван с оттоманкой",
    28,
  ],
  [
    "bed",
    "Paturi",
    "Paturi|Кровати",
    "Pat cu tăblie tapițată|Кровать с мягким изголовьем",
    "Pat albastru cu tăblie tapițată|Синяя кровать с мягким изголовьем",
    35,
  ],
  [
    "table",
    "Mese",
    "Mese și scaune|Столы и стулья",
    "Masă cu blat ceramic|Стол с керамической столешницей",
    "Masă cu blat ceramic și scaune tapițate|Стол с керамической столешницей и мягкие стулья",
    38,
  ],
  [
    "pearl",
    "Dulapuri",
    "Dulapuri|Шкафы",
    "Dulap cu șase uși|Шестидверный шкаф",
    "Dulap gri deschis cu șase uși|Светло-серый шестидверный шкаф",
    36,
  ],
  [
    "graphite",
    "Dulapuri",
    "Dulapuri glisante|Шкафы-купе",
    "Dulap cu oglindă|Шкаф с зеркалом",
    "Dulap grafit cu oglindă|Графитовый шкаф-купе с зеркалом",
    37,
  ],
] as const;
type Category = { id: number; title: string };
export default function HomeCampaign({
  cats,
  lang,
  offline,
  open,
}: {
  cats: Category[];
  lang: string;
  offline?: boolean;
  open: (id: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [index, set] = useState(0),
    start = useRef<number | null>(null);
  const list = slides.flatMap((s) => {
    const c = cats.find((x) => x.title.split("|")[0].trim() === s[1]);
    return c ? [{ s, c }] : [];
  });
  if (!list.length) return null;
  const i = index % list.length,
    { s, c } = list[i],
    t = (v: string) => v.split("|")[+(lang === "ru")];
  const shift = (d: number) => set((i + d + list.length) % list.length);
  return (
    <section
      className={styles.frame+" ruby-campaign"}
      aria-label={t("Colecții NovaMobil|Коллекции NovaMobil")}
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (start.current === null) return;
        const d = start.current - e.changedTouches[0].clientX;
        start.current = null;
        if (Math.abs(d) > 60) shift(Math.sign(d));
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
      <motion.a
        initial={reduceMotion ? false : { opacity: 0, x: 22 }}
        animate={{ opacity: 1, x: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, x: -22 }}
        transition={{ duration: reduceMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        className={styles.card}
        key={s[0]}
        href={offline ? "#" : shopPath(lang, "c", c)}
        onClick={(e) => {
          if (offline) {
            e.preventDefault();
            open(c.id);
          }
        }}
      >
        <div
          className={styles.photo}
          style={{ aspectRatio: (3 * (100 - s[5])) / 100 }}
        >
          <img
            src={"/brand/campaign/" + s[0] + ".webp"}
            style={{ width: 10000 / (100 - s[5]) + "%" }}
            alt={t(s[4])}
            fetchPriority="high"
          />
        </div>
        <div className={styles.copy} aria-live="polite">
          <div className={styles.label}>{t(s[2])}</div>
          <h1 style={{color:"inherit"}}>{t(s[3])}</h1>
          <span>
            {t("Vezi categoria|В каталог")}{" "}
            <ChevronRight size={18} />
          </span>
        </div>
      </motion.a>
      </AnimatePresence>
      <div className={styles.nav}>
        <button aria-label={t("Anterior|Назад")} onClick={() => shift(-1)}>
          <ChevronLeft />
        </button>
        {list.map(({ s }, n) => (
          <button
            key={s[0]}
            aria-label={t(s[3])}
            aria-pressed={n === i}
            onClick={() => set(n)}
          >
            <i />
          </button>
        ))}
        <button aria-label={t("Următor|Далее")} onClick={() => shift(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
