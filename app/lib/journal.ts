import { cityKey, type Zone } from "./delivery";
export const stories = [
  {
    slugs: ["pat-si-saltea", "krovat-i-matras"],
    categories: ["paturi", "saltele"],
    title:
      "Cum alegi patul și salteaua împreună|Как подобрать кровать и матрас",
    lead: "Un pat de 160 × 200 cm poate ocupa mai mult de 160 cm în dormitor. Iată ce măsori înainte de comandă.|Кровать со спальным местом 160 × 200 см может быть шире 160 см. Что измерить перед заказом?",
    rows: [
      [
        "Începe cu spațiul liber|Начните со свободного места",
        "Măsoară între plinte și marchează pe podea conturul exterior al cadrului, inclusiv tăblia. Deschide ușa și sertarele până la capăt. Dacă ating marcajul, verifică un cadru mai îngust înainte să reduci lățimea saltelei.|Измерьте расстояние между плинтусами и отметьте на полу внешний контур каркаса с изголовьем. Полностью откройте дверь и ящики. Если они задевают разметку, сначала поищите более узкий каркас.",
      ],
      [
        "Verifică locul de dormit|Проверьте спальное место",
        "Cere dimensiunea interioară a cadrului. Pentru un loc de dormit de 160 × 200 cm caută inițial o saltea marcată la fel. Confirmă cu furnizorul înălțimea admisă, mai ales dacă patul are mecanism de ridicare.|Уточните внутренние размеры каркаса. Для спального места 160 × 200 см подберите матрас той же маркировки. Проверьте допустимую высоту, особенно для модели с подъёмным механизмом.",
      ],
      [
        "Compară două devize complete|Сравните две полные сметы",
        "Scrie separat prețul cadrului, al somierei și al saltelei. Dacă o piesă este inclusă în set, marcheaz-o ca inclusă. Adaugă transportul și montajul înainte de a compara totalurile.|Запишите стоимость каркаса, основания и матраса отдельно. Отметьте, что уже входит в комплект. Прибавьте доставку и сборку, затем сравните итоговые суммы.",
      ],
    ],
  },
  {
    slugs: ["masa-cu-sase-scaune", "stol-i-shest-stulev"],
    categories: ["mese", "scaune"],
    title:
      "Încap șase scaune la masa aleasă?|Поместятся ли шесть стульев за столом?",
    lead: "Verifică lățimea scaunelor, poziția picioarelor mesei și spațiul de trecere înainte să cumperi setul.|Перед покупкой проверьте ширину стульев, расположение ножек стола и место для прохода.",
    rows: [
      [
        "Măsoară scaunul în punctul cel mai lat|Измерьте стул в самом широком месте",
        "Două scaune cu lățimea de 52 cm ocupă cel puțin 104 cm unul lângă altul, fără spațiu între ele. Măsoară și brațele, care pot împiedica apropierea de blat.|Два стула шириной 52 см занимают минимум 104 см без зазора. Измерьте и подлокотники, которые могут упираться в столешницу.",
      ],
      [
        "Verifică baza, inclusiv la o masă rotundă|Проверьте основание круглого стола",
        "Marchează conturul blatului cu bandă de hârtie. Așază șase contururi de carton de mărimea scaunelor și marchează suporturile mesei. Diametrul singur nu îți spune dacă scaunele intră sub blat.|Обозначьте контур столешницы малярной лентой. Разложите шесть картонных шаблонов стульев и отметьте опоры. Одного диаметра недостаточно, чтобы понять, задвинутся ли стулья.",
      ],
      [
        "Simulează o cină|Представьте обычный ужин",
        "Trage un scaun și încearcă să treci în spatele lui cu o tavă. La o masă extensibilă repetă testul cu blatul deschis. În configurator verifică separat bugetul pentru patru și șase scaune.|Отодвиньте стул и пройдите за ним с подносом. Повторите проверку с разложенным столом. В конфигураторе сравните стоимость четырёх и шести стульев.",
      ],
    ],
  },
  {
    slugs: ["canapea-extensibila", "raskladnoi-divan"],
    categories: ["canapele"],
    title:
      "Canapeaua extensibilă, de la intrare până în living|Раскладной диван от подъезда до гостиной",
    lead: "Trei măsurători pentru a verifica accesul, deschiderea canapelei și locul de dormit.|Три замера для проверки прохода, раскладывания и спального места.",
    rows: [
      [
        "Cel mai mare colet|Самая крупная упаковка",
        "Cere dimensiunile coletului cel mai voluminos și întreabă dacă brațele se demontează. Notează lățimea utilă a ușilor cu foaia deschisă și spațiul de întoarcere de pe palier.|Уточните габариты самой большой упаковки и снимаются ли подлокотники. Измерьте ширину открытых дверей и пространство для поворота на лестничной площадке.",
      ],
      [
        "Adâncimea după deschidere|Глубина после раскладывания",
        "Cere adâncimea totală cu mecanismul desfăcut. Măsoară de la perete până la primul obstacol, inclusiv măsuța. Verifică dacă spătarul are nevoie de spațiu în spate.|Уточните полную глубину разложенного дивана. Измерьте расстояние от стены до ближайшего препятствия и проверьте, нужен ли зазор за спинкой.",
      ],
      [
        "Suprafața utilă|Полезная площадь",
        "Lungimea totală include de obicei și brațele. Cere lățimea și lungimea exactă a locului de dormit, apoi o filmare a mecanismului pentru modelul ales.|Общая длина обычно включает подлокотники. Уточните размеры спального места и попросите видео работы механизма выбранной модели.",
      ],
    ],
  },
];
export const blogPath = (l: string, i?: number) =>
  "/" +
  l +
  "/blog" +
  (i === undefined ? "" : "/" + stories[i].slugs[+(l === "ru")]);
export const cityPath = (l: string, z: Zone) =>
  "/" +
  l +
  (l === "ru" ? "/dostavka/" : "/livrare/") +
  encodeURIComponent(cityKey(z.ro).replaceAll(" ", "-"));
export function served(zones: Zone[] = []) {
  const seen = new Set<string>();
  return zones.filter((z) => {
    const path = cityPath("ro", z);
    if (
      !z.ro.trim() ||
      !z.ru.trim() ||
      z.delivery == null ||
      !Number.isFinite(z.delivery) ||
      z.delivery < 0 ||
      seen.has(path) ||
      /[/?#]/.test(z.ro) ||
      /^\.+$/.test(z.ro.trim())
    )
      return false;
    seen.add(path);
    return true;
  });
}
