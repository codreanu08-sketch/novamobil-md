export const titles = [
  "Canapele|Диваны",
  "Paturi|Кровати",
  "Saltele|Матрасы",
  "Dulapuri|Шкафы",
  "Dormitoare|Спальни",
  "Mese|Столы",
  "Scaune|Стулья",
  "Living|Гостиная",
  "Mobilă pentru copii|Детская мебель",
  "Mobilă pentru oficiu|Офисная мебель",
];
const products = [
  "Canapea Oliva|Диван Oliva",
  "Pat Luna|Кровать Luna",
  "Saltea Nori|Матрас Nori",
  "Dulap Nord|Шкаф Nord",
  "Dormitor Alba|Спальня Alba",
  "Masă rotundă Arco|Круглый стол Arco",
  "Scaun Mira|Стул Mira",
  "Comodă TV Linea|Тумба ТВ Linea",
  "Pat junior Pino|Детская кровать Pino",
  "Birou Forma|Письменный стол Forma",
];
export const categories = titles.map((title, id) => ({
  id,
  title,
  menuImage: "/" + id + ".webp",
}));
export const items = products.map((title, id) => ({
  id,
  title,
  category: id,
  subcategory: id,
  price: [11990, 8490, 3490, 9990, 18900, 4590, 1850, 6490, 5300, 3900][id],
  image: "/" + id + ".webp",
  detail: "/d" + id + ".webp",
  sizes: [
    "230 × 98;260 × 98",
    "160 × 200;180 × 200",
    "140 × 200;160 × 200",
    "180 × 60;210 × 60",
    "260 × 220;280 × 220",
    "100 × 100;120 × 120",
    "52 × 56",
    "180 × 42;200 × 42",
    "80 × 160;90 × 180",
    "120 × 60;140 × 70",
  ][id],
  material: [0, 1, 2, 6].includes(id) ? "Textil|Текстиль" : "Stejar|Дуб",
  colors:
    id === 0
      ? "Verde|Зелёный;Bej|Бежевый"
      : [1, 2, 6].includes(id)
        ? "Bej|Бежевый;Ivoriu|Слоновая кость"
        : "Natural|Натуральный;Nuc|Орех",
  stock: "De confirmat|Уточняется",
  stockCount: -1,
}));
export const seed = {
  products: items,
  categories,
  subcategories: titles.map((title, id) => ({
    id,
    category: id,
    title: [
      "Canapele textile|Тканевые диваны",
      "Paturi tapițate|Мягкие кровати",
      "Saltele duble|Двуспальные матрасы",
      "Dulapuri pentru haine|Платяные шкафы",
      "Seturi pentru dormitor|Спальные гарнитуры",
      "Mese rotunde|Круглые столы",
      "Scaune tapițate|Мягкие стулья",
      "Comode TV|Тумбы ТВ",
      "Paturi pentru copii|Детские кровати",
      "Birouri|Письменные столы",
    ][id],
  })),
  banners: [
    { id: 0, title: "Confortul de acasă|Уют вашего дома", product: 0 },
    { id: 1, title: "Dimineți liniștite|Спокойное утро", product: 1 },
    { id: 2, title: "La masă împreună|Вместе за столом", product: 5 },
  ],
  discounts: [] as { id: number; product: number; percent: number }[],
  settings: [{ id: 0, phone: "068 688 484", email: "" }],
};
export type Catalog = typeof seed & {deliveryZones?:import("./lib/delivery").Zone[]};
