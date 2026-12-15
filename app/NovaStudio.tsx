"use client";
import { useEffect, useState } from "react";
import { Check, Heart, Link2, ArrowRight } from "lucide-react";
const models = ["Linea", "Onda", "Fag", "Nido", "Alto"];
const colors = [
  ["#74917a", "Salvie|Шалфей"],
  ["#eddbbd", "Nisip|Песочный"],
  ["#ca7453", "Teracotă|Терракота"],
  ["#b28c6e", "Caramel|Карамель"],
  ["#45668d", "Albastru|Синий"],
  ["#284e40", "Smarald|Изумруд"],
  ["#984659", "Bordo|Бордо"],
  ["#414752", "Antracit|Антрацит"],
];
const key = "nova-studio-v1";
const valid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-4]-[0-7]$/.test(v);
export default function NovaStudio({
  t,
  quote,
}: {
  t: (s: string) => string;
  quote: (s: string) => void;
}) {
  const [choice, select] = useState("0-0"),
    [saved, save] = useState<string[]>([]),
    [notice, setNotice] = useState(""),
    [fallback, setFallback] = useState("");
  const [model, tone] = choice.split("-").map(Number);
  const color = t(colors[tone][1]);
  const current = models[model] + " · " + color;
  const liked = saved.includes(choice);
  useEffect(() => {
    const v = new URLSearchParams(location.search).get("studio");
    if (valid(v)) select(v);
    try {
      const list = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(list)) save(list.filter(valid));
    } catch {}
  }, []);
  function choose(v: string) {
    select(v);
    setNotice("");
    setFallback("");
  }
  function url() {
    return (
      location.origin + location.pathname + "?studio=" + choice + "#nova-studio"
    );
  }
  function toggle() {
    const next = liked ? saved.filter((x) => x !== choice) : [choice, ...saved];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      save(next);
      setNotice(
        liked
          ? t("Eliminat din selecții|Удалено из сохранённых")
          : t("Salvat pe acest dispozitiv|Сохранено на устройстве"),
      );
    } catch {
      setNotice(t("Salvarea locală este dezactivată.|Сохранение отключено."));
    }
  }
  async function share() {
    const value = url();
    try {
      await navigator.clipboard.writeText(value);
      setNotice(t("Link copiat|Ссылка скопирована"));
    } catch {
      setFallback(value);
    }
  }
  return (
    <section id="nova-studio" className="nova-studio">
      <div
        className="ns-view"
        role="img"
        aria-label={
          t("Masă din lemn și patru scaune|Деревянный стол и четыре стула") +
          " · " +
          current
        }
      >
        {models.map((name, i) => (
          <div key={name} className="ns-layer" data-active={model === i}>
            <img
              src={"/studio/" + i + ".webp"}
              alt=""
              width="1080"
              height="810"
              loading="lazy"
            />
            <span
              style={{
                backgroundColor: colors[tone][0],
                maskImage: "url(/studio/" + i + "-mask.webp)",
                WebkitMaskImage: "url(/studio/" + i + "-mask.webp)",
              }}
            />
          </div>
        ))}
        <div className="ns-label">
          Nova<b>Studio</b> · {t("Demo|Демо")}
        </div>
      </div>
      <div className="ns-panel">
        <h2>{t("Cum ar arăta la tine?|Как это будет у вас дома?")}</h2>
        <p>
          {t(
            "Schimbă modelul și culoarea scaunelor direct în imagine.|Меняйте модель и цвет стульев прямо на изображении.",
          )}
        </p>
        <h3>{t("Modelul scaunelor|Модель стульев")}</h3>
        <div className="ns-models">
          {models.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === model}
              onClick={() => choose(i + "-" + tone)}
            >
              <span>
                <img src={"/studio/" + i + ".webp"} alt="" loading="lazy" />
              </span>
              {name}
            </button>
          ))}
        </div>
        <h3>
          {t("Tapițerie|Обивка")} · <span aria-live="polite">{color}</span>
        </h3>
        <div className="ns-colors">
          {colors.map(([hex, name], i) => (
            <button
              key={hex}
              title={t(name)}
              aria-label={t(name)}
              aria-pressed={i === tone}
              onClick={() => choose(model + "-" + i)}
            >
              <span style={{ background: hex }}>
                {i === tone && (
                  <Check color={i === 1 ? "#102e50" : "white"} size={16} />
                )}
              </span>
            </button>
          ))}
        </div>
        <div className="ns-tools">
          <button aria-pressed={liked} onClick={toggle}>
            <Heart size={17} fill={liked ? "currentColor" : "none"} />
            {liked ? t("Salvat|Сохранено") : t("Salvează|Сохранить")}
          </button>
          <button onClick={share}>
            <Link2 size={17} />
            {t("Copiază linkul|Скопировать ссылку")}
          </button>
        </div>
        {notice && <small role="status">{notice}</small>}
        {fallback && (
          <input
            aria-label="Link"
            readOnly
            value={fallback}
            onFocus={(e) => e.target.select()}
          />
        )}
        {saved.length > 0 && (
          <details>
            <summary>
              {t("Configurații salvate|Сохранённые варианты")} ({saved.length})
            </summary>
            {saved.map((v) => {
              const [a, b] = v.split("-").map(Number);
              return (
                <button key={v} onClick={() => choose(v)}>
                  {models[a]} · {t(colors[b][1])}
                </button>
              );
            })}
          </details>
        )}
        <button
          className="green"
          onClick={() =>
            quote(
              "NovaStudio · " +
                t(
                  "Demo, masă rotundă și 4 scaune|Демо, круглый стол и 4 стула",
                ) +
                " · " +
                current +
                "\n" +
                url(),
            )
          }
        >
          {t("Cere o ofertă similară|Запросить похожий комплект")}
          <ArrowRight size={17} />
        </button>
        <small>
          {t(
            "Modele ilustrative. Prețul și disponibilitatea se confirmă la cerere.|Модели для примера. Цена и наличие уточняются по запросу.",
          )}
        </small>
      </div>
    </section>
  );
}
