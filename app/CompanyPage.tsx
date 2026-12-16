import GuidePage from "./GuidePage";
import { ArrowRight } from "lucide-react";
import ContactLinks from "./ContactLinks";
import { companyPath, keys, sections, type Section } from "./company";
export default function Company({
  section,
  lang,
  contact,
  preview,
}: {
  section: Section;
  lang: string;
  contact: { phone: string; email: string };
  preview: boolean;
}) {
  if (section !== "about" && section !== "contacts" && section !== "suppliers")
    return (
      <GuidePage
        section={section}
        lang={lang}
        phone={contact.phone}
        preview={preview}
      />
    );
  const i = +(lang === "ru"),
    t = (ro: string, ru: string) => (i ? ru : ro);
  const supplier = section === "suppliers",
    about = section === "about";
  const title = sections[section].title[i];
  const lead = about
    ? t(
        "NovaMobil.md este un magazin online de mobilă pentru Republica Moldova. Vrem să poți vedea dintr-o privire cât loc ocupă o piesă, cu ce se potrivește și cât te costă întregul set.",
        "NovaMobil.md — интернет-магазин мебели для Молдовы. Мы хотим, чтобы вы сразу видели, сколько места займёт мебель, с чем она сочетается и сколько стоит весь комплект.",
      )
    : supplier
      ? t(
          "Produci sau distribui mobilă în Republica Moldova? Trimite-ne câteva modele din gama ta și hai să discutăm cum le putem prezenta pe NovaMobil.md.",
          "Производите или поставляете мебель в Молдове? Пришлите несколько моделей из вашего ассортимента. Обсудим, как представить их на NovaMobil.md.",
        )
      : t(
          "Ai o întrebare despre un model, dimensiuni sau livrare? Sună-ne sau scrie-ne în română ori rusă.",
          "Есть вопрос о модели, размерах или доставке? Позвоните или напишите нам на румынском или русском языке.",
        );
  const rows = about
    ? [
        [
          t("Măsoară spațiul", "Измерьте пространство"),
          t(
            "La un pat, verifică atât dimensiunea saltelei, cât și lățimea totală cu tăblie.",
            "Для кровати проверьте размер матраса и полную ширину с изголовьем.",
          ),
        ],
        [
          t("Compară modelele", "Сравните модели"),
          t(
            "Adaugă două produse la comparație ca să vezi împreună materialele, dimensiunile și prețurile.",
            "Добавьте две модели к сравнению, чтобы сопоставить материалы, размеры и цены.",
          ),
        ],
        [
          t("Pregătește setul", "Составьте комплект"),
          t(
            "La mesele cu scaune recomandate, alege numărul de scaune și verifică totalul în coș.",
            "Если к столу предложены стулья, выберите их количество и проверьте сумму в корзине.",
          ),
        ],
      ]
    : supplier
      ? [
          [
            t("Firma și gama", "Компания и ассортимент"),
            t(
              "Include denumirea firmei, localitatea, persoana de contact și categoriile de mobilă.",
              "Укажите название компании, город, контактное лицо и категории мебели.",
            ),
          ],
          [
            t("Modele și prețuri", "Модели и цены"),
            t(
              "Propune 3–5 modele cu dimensiuni, materiale și prețuri pentru revânzători. Precizează ce fotografii putem publica.",
              "Предложите 3–5 моделей с размерами, материалами и оптовыми ценами. Уточните, какие фото можно публиковать.",
            ),
          ],
          [
            t("Stoc și livrare", "Склад и доставка"),
            t(
              "Spune-ne cum actualizezi stocul, de unde se ridică marfa și care sunt termenele și condițiile de garanție.",
              "Расскажите, как обновляются остатки, откуда забирать товар, каковы сроки поставки и условия гарантии.",
            ),
          ],
        ]
      : [
          [
            t("Alegerea produsului", "Выбор мебели"),
            t(
              "Trimite linkul produsului, culoarea preferată și dimensiunile spațiului disponibil.",
              "Пришлите ссылку на товар, желаемый цвет и размеры свободного места.",
            ),
          ],
          [
            t("Livrare și montaj", "Доставка и сборка"),
            t(
              "Menționează localitatea, etajul, dacă ai lift și dacă ai nevoie de montaj.",
              "Укажите населённый пункт, этаж, наличие лифта и нужна ли сборка.",
            ),
          ],
        ];
  return (
    <article className="nm-company">
      <nav aria-label={t("Navigare", "Навигация")}>
        <a href={"/" + lang}>{t("Acasă", "Главная")}</a> / {title}
      </nav>
      <div className="nm-intro">
        <div>
          <h1>{title}</h1>
          <p>{lead}</p>
          {about ? (
            <a className="nm-browse" href={"/" + lang}>
              {t("Descoperă mobilierul", "Смотреть мебель")}{" "}
              <ArrowRight size={18} />
            </a>
          ) : (
            <>
              <ContactLinks
                phone={contact.phone}
                message={
                  supplier
                    ? t(
                        "Bună ziua! Aș vrea să discutăm despre o colaborare cu NovaMobil.md. Reprezint firma ",
                        "Здравствуйте! Хотим обсудить сотрудничество с NovaMobil.md. Представляю компанию ",
                      )
                    : t(
                        "Bună ziua! Am o întrebare despre ",
                        "Здравствуйте! У меня вопрос о ",
                      )
                }
              />
              {contact.email && (
                <a href={"mailto:" + contact.email}>{contact.email}</a>
              )}
            </>
          )}
        </div>
        <img
          src={about ? "/interior.webp" : supplier ? "/d5.webp" : "/5.webp"}
          alt=""
        />
      </div>
      {preview && (
        <p className="nm-note">
          {t(
            "Magazinul este în pregătire. Catalogul este demonstrativ, iar comenzile online sunt dezactivate.",
            "Магазин готовится к открытию. Каталог демонстрационный, онлайн-заказы отключены.",
          )}
        </p>
      )}
      <h2>
        {about
          ? t("Cum alegi mobila", "Как выбрать мебель")
          : supplier
            ? t("Ce să incluzi în propunere", "Что включить в предложение")
            : t("Ce detalii ne ajută", "Что указать в сообщении")}
      </h2>
      <div className="nm-steps">
        {rows.map(([name, body], n) => (
          <section key={name}>
            <small>0{n + 1}</small>
            <h3>{name}</h3>
            <p>{body}</p>
          </section>
        ))}
      </div>
      <nav>
        {keys
          .filter(
            (k) =>
              k !== section &&
              ["about", "contacts", "suppliers", "faq"].includes(k),
          )
          .map((k) => (
            <a key={k} href={companyPath(k, lang)}>
              {sections[k].title[i]} <ArrowRight size={16} />
            </a>
          ))}
      </nav>
    </article>
  );
}
