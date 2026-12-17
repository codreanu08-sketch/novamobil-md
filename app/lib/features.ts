export type Feature = { name: string; value: string };
type Entry = { category: number; features?: Feature[] };
export function features(product: unknown): Feature[] {
  const list = (product as Entry)?.features;
  return Array.isArray(list) ? list : [];
}
export function validFeatures(p: unknown) {
  const list = (p as Entry).features;
  if (list === undefined) return true;
  const valid = (text: string) =>
    typeof text === "string" &&
    text.length <= 160 &&
    text.split("|").length === 2 &&
    text.split("|").every((s) => s.trim().length > 0);
  return (
    Array.isArray(list) &&
    list.length <= 24 &&
    list.every((f) => f && valid(f.name) && valid(f.value)) &&
    new Set(list.map((f) => f.name)).size === list.length
  );
}
export function featureOptions(items: Entry[]) {
  const options = new Map<string, Set<string>>();
  for (const item of items)
    for (const f of features(item)) {
      if (!options.has(f.name)) options.set(f.name, new Set());
      options.get(f.name)!.add(f.value);
    }
  return options;
}
export const presets: Record<string, string[]> = {
  canapele: [
    "Mecanism|Механизм",
    "Ladă de depozitare|Ящик для хранения",
    "Număr de locuri|Количество мест",
    "Orientare colț|Сторона угла",
  ],
  paturi: [
    "Ladă de depozitare|Ящик для хранения",
    "Mecanism de ridicare|Подъёмный механизм",
    "Somieră inclusă|Основание в комплекте",
  ],
  saltele: [
    "Rigiditate|Жёсткость",
    "Tip arcuri|Тип пружин",
    "Înălțime (cm)|Высота (см)",
  ],
  dulapuri: [
    "Număr de uși|Количество дверей",
    "Tip uși|Тип дверей",
    "Oglindă|Зеркало",
  ],
  mese: [
    "Formă|Форма",
    "Extensibilă|Раскладной стол",
    "Număr de locuri|Количество мест",
  ],
  scaune: [
    "Cotiere|Подлокотники",
    "Material picioare|Материал ножек",
    "Înălțime șezut (cm)|Высота сиденья (см)",
  ],
  dormitoare: ["Piese incluse|Состав комплекта"],
  living: ["Tip mobilier|Тип мебели"],
  "mobila pentru copii": ["Tip mobilier|Тип мебели"],
  "mobila pentru oficiu": ["Tip mobilier|Тип мебели"],
};

export const commonFeatures = [
  "Producător|Производитель",
  "Țara de origine|Страна производства",
  "Colecție|Коллекция",
  "Garanție (luni)|Гарантия (мес.)",
  "Greutate netă (kg)|Вес нетто (кг)",
  "Număr de colete|Количество упаковок",
  "Dimensiuni colete (cm)|Размеры упаковок (см)",
  "Montaj necesar|Требуется сборка",
  "Întreținere|Уход",
];
const frame = "Material cadru|Материал каркаса",
  load = "Sarcină maximă (kg)|Максимальная нагрузка (кг)",
  cover = "Tapițerie|Обивка",
  legs = "Material picioare|Материал ножек",
  base = "Material corp|Материал корпуса",
  front = "Material fronturi|Материал фасадов",
  shelves = "Număr de rafturi|Количество полок",
  drawers = "Număr de sertare|Количество ящиков",
  soft = "Închidere amortizată|Доводчики",
  height = "Înălțime (cm)|Высота (см)",
  sleep = "Suprafață de dormit (cm)|Спальное место (см)",
  mat = "Saltea inclusă|Матрас в комплекте",
  depth = "Adâncime șezut (cm)|Глубина сиденья (см)",
  top = "Material blat|Материал столешницы",
  thick = "Grosime blat (mm)|Толщина столешницы (мм)",
  wall = "Fixare pe perete|Крепление к стене";
const extra: Record<string, string[]> = {
  canapele: [
    "Extensibilă|Раскладной диван",
    sleep,
    frame,
    cover,
    "Umplutură șezut|Наполнитель сиденья",
    depth,
    "Înălțime șezut (cm)|Высота сиденья (см)",
    height,
    "Huse detașabile|Съёмные чехлы",
    legs,
    load,
  ],
  paturi: [
    sleep,
    mat,
    frame,
    cover,
    "Înălțime tăblie (cm)|Высота изголовья (см)",
    "Dimensiuni exterioare (cm)|Внешние размеры (см)",
    "Înălțime recomandată saltea (cm)|Рекомендуемая высота матраса (см)",
    "Tip somieră|Тип основания",
    "Spațiu sub pat (cm)|Просвет под кроватью (см)",
    legs,
    load,
  ],
  saltele: [
    "Compoziție straturi|Состав слоёв",
    "Husă detașabilă|Съёмный чехол",
    "Sarcină pe loc (kg)|Нагрузка на спальное место (кг)",
    "Zone de confort|Зоны комфорта",
    "Arcuri pe m²|Пружин на м²",
    "Reversibilă|Двусторонний матрас",
    "Densitate spumă (kg/m³)|Плотность пены (кг/м³)",
    "Material husă|Материал чехла",
    "Ambalare în rulou|Скручен в рулон",
  ],
  dulapuri: [
    base,
    front,
    shelves,
    drawers,
    "Bare pentru umerașe|Штанги для одежды",
    soft,
    height,
    "Adâncime utilă (cm)|Полезная глубина (см)",
    "Tip mânere|Тип ручек",
    wall,
  ],
  mese: [
    top,
    "Lungime extinsă (cm)|Длина в разложенном виде (см)",
    thick,
    height,
    legs,
    "Mecanism de extensie|Механизм раскладки",
    "Locuri după extindere|Мест после раскладки",
    "Diametru (cm)|Диаметр (см)",
    load,
  ],
  scaune: [
    cover,
    frame,
    depth,
    "Lățime șezut (cm)|Ширина сиденья (см)",
    height,
    load,
    "Rotativ|Вращение",
    "Stivuibil|Штабелируемый",
    "Înălțime spătar (cm)|Высота спинки (см)",
  ],
  dormitoare: [
    "Dimensiuni pat (cm)|Размеры кровати (см)",
    sleep,
    "Dimensiuni dulap (cm)|Размеры шкафа (см)",
    "Număr de noptiere|Количество тумб",
    "Comodă inclusă|Комод в комплекте",
    mat,
    "Somieră inclusă|Основание в комплекте",
    base,
    front,
    soft,
    "Configurație modulară|Модульная система",
  ],
  living: [
    base,
    front,
    shelves,
    drawers,
    soft,
    height,
    wall,
    "Diagonală maximă TV (inci)|Максимальная диагональ ТВ (дюймы)",
    "Orificii pentru cabluri|Отверстия для проводов",
    "Iluminare inclusă|Подсветка в комплекте",
    load,
  ],
  "mobila pentru copii": [
    "Vârstă recomandată|Рекомендуемый возраст",
    sleep,
    frame,
    mat,
    "Barieră de protecție|Защитный бортик",
    "Muchii rotunjite|Скруглённые края",
    "Înălțime reglabilă|Регулировка высоты",
    wall,
    drawers,
    height,
    load,
  ],
  "mobila pentru oficiu": [
    top,
    thick,
    frame,
    drawers,
    height,
    "Reglare înălțime|Регулировка высоты",
    "Organizare cabluri|Организация проводов",
    "Suport lombar|Поясничная поддержка",
    "Cotiere|Подлокотники",
    "Tip roți|Тип колёс",
    load,
  ],
};
for (const [key, fields] of Object.entries(extra)) presets[key].push(...fields);
