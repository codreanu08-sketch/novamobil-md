import { guides } from "./guides";
export const sections = {
  ...guides,
  about: {
    slug: ["despre-noi", "o-nas"],
    title: ["Despre noi", "О нас"],
    description: [
      "Cum alegi mobilierul pentru casa ta cu NovaMobil.md în Republica Moldova.",
      "Как выбрать мебель для дома с NovaMobil.md в Молдове.",
    ],
  },
  suppliers: {
    slug: ["devino-furnizor", "postavshchikam"],
    title: ["Devino furnizor", "Поставщикам"],
    description: [
      "Propune mobilier pentru catalogul NovaMobil.md. Vezi ce date ne trebuie pentru prima discuție.",
      "Предложите мебель для каталога NovaMobil.md. Узнайте, что подготовить к первому разговору.",
    ],
  },
  contacts: {
    slug: ["contacte", "kontakty"],
    title: ["Contacte", "Контакты"],
    description: [
      "Întrebări despre mobilier sau colaborare? Contactează NovaMobil.md prin telefon, WhatsApp sau Viber.",
      "Вопросы о мебели или сотрудничестве? Свяжитесь с NovaMobil.md по телефону, в WhatsApp или Viber.",
    ],
  },
};
export type Section = keyof typeof sections;
export const keys = Object.keys(sections) as Section[];
export const companyPath = (key: Section, lang: string) =>
  "/" + lang + "/" + sections[key].slug[+(lang === "ru")];
