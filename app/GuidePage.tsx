import { guides } from "./guides";
import { companyPath } from "./company";
import ContactLinks from "./ContactLinks";
import { ChevronDown, ArrowRight } from "lucide-react";
export default function GuidePage({
  section,
  lang,
  preview,
  phone,
}: {
  section: keyof typeof guides;
  lang: string;
  preview: boolean;
  phone: string;
}) {
  const i = +(lang === "ru"),
    t = (ro: string, ru: string) => (i ? ru : ro);
  const { title, description, rows } = guides[section];
  const lines = [...rows];
  if (section === "order")
    lines.push(
      preview
        ? [
            "În modul demo",
            "В деморежиме",
            "Poți testa coșul, dar nu poți trimite comanda. Pentru întrebări, deschide pagina produsului și alege WhatsApp.",
            "Можно проверить корзину, но отправка заказа отключена. Для вопросов откройте страницу товара и выберите WhatsApp.",
          ]
        : [
            "Trimite comanda",
            "Отправьте заказ",
            "Completează datele de contact și adresa, apoi apasă „Trimite comanda”. Confirmarea se face telefonic.",
            "Введите контактные данные и адрес, затем нажмите «Отправить заказ». Подтверждение по телефону.",
          ],
    );
  if (section === "privacy") {
    lines.push(
      preview
        ? [
            "Statistici",
            "Статистика",
            "În demo, statisticile magazinului și formularele de comandă și contact sunt dezactivate.",
            "В демоверсии статистика магазина и формы заказа и связи отключены.",
          ]
        : [
            "Statistici",
            "Статистика",
            "Cu acordul tău, măsurăm vizitele, paginile, produsele și durata vizualizării folosind identificatori de browser și sesiune. Poți schimba alegerea din Setări statistici în subsol.",
            "С вашего согласия мы учитываем посещения, страницы, товары и время просмотра с помощью идентификаторов браузера и сеанса. Выбор можно изменить в настройках статистики внизу страницы.",
          ],
    );
    if (!preview)
      lines.push([
        "Comenzi",
        "Заказы",
        "Folosim datele din formular, inclusiv numele, telefonul, adresa și produsele alese, pentru confirmarea și gestionarea comenzii.",
        "Данные формы, включая имя, телефон, адрес и выбранные товары, используются для подтверждения и обработки заказа.",
      ]);
  }
  return (
    <article className="nm-company nm-guide">
      <nav aria-label={t("Navigare", "Навигация")}>
        <a href={"/" + lang}>{t("Acasă", "Главная")}</a> / {title[i]}
      </nav>
      <div className="nm-layout">
        <div>
          <h1>{title[i]}</h1>
          <p>{description[i]}</p>
          {preview && (
            <p className="nm-note">
              {t(
                "Versiune demo. Produsele și prețurile sunt ilustrative. Nu preluăm comenzi sau plăți.",
                "Демоверсия. Товары и цены приведены для примера. Заказы и платежи не принимаются.",
              )}
            </p>
          )}
          {lines.map((r, n) =>
            section === "faq" ? (
              <details key={r[0]}>
                <summary>
                  {r[i]}
                  <ChevronDown size={20} />
                </summary>
                <p>{r[i + 2]}</p>
              </details>
            ) : (
              <div className="nm-line" key={r[0]}>
                <b>0{n + 1}</b>
                <div>
                  <h2>{r[i]}</h2>
                  <p>{r[i + 2]}</p>
                </div>
              </div>
            ),
          )}
          {section === "returns" && (
            <a href="https://consumator.gov.md/">
              {t("Protecția consumatorilor", "Защита потребителей")} ↗
            </a>
          )}
          {section === "privacy" && (
            <a href="https://datepersonale.md/">
              {t(
                "Centrul Național pentru Protecția Datelor cu Caracter Personal",
                "Национальный центр по защите персональных данных",
              )}{" "}
              ↗
            </a>
          )}
        </div>
        <div className="nm-help">
          <h2>{t("Ai întrebări?", "Остались вопросы?")}</h2>
          <ContactLinks phone={phone} />
          <nav>
            {(Object.keys(guides) as (keyof typeof guides)[])
              .filter((k) => k !== section)
              .map((k) => (
                <a key={k} href={companyPath(k, lang)}>
                  {guides[k].title[i]} <ArrowRight size={16} />
                </a>
              ))}
          </nav>
        </div>
      </div>
    </article>
  );
}
