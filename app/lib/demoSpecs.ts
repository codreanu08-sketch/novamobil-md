// Only for the public illustration catalog. Never imported into a supplier record.
import { presets } from "./features";
import { seed } from "../data";
const samples: [string, number[], string[]][] = [
  ["canapele", [2, 4, 6, 9], ["3|3", "Nu|Нет", "Lemn|Дерево", "58|58"]],
  ["paturi", [2, 0, 4, 7], ["Da|Да", "Da|Да", "Nu|Нет", "110|110"]],
  [
    "saltele",
    [0, 2, 1, 4],
    ["Medie|Средняя", "22|22", "Independente|Независимые", "Da|Да"],
  ],
  ["dulapuri", [1, 0, 2, 5], ["Glisante|Раздвижные", "3|3", "Da|Да", "6|6"]],
  ["dormitoare", [3, 4, 5, 6], ["2|2", "Da|Да", "Nu|Нет", "Da|Да"]],
  ["mese", [0, 2, 1, 6], ["Rotundă|Круглая", "4|4", "Nu|Нет", "75|75"]],
  ["scaune", [2, 0, 1, 5], ["46|46", "Nu|Нет", "Stejar|Дуб", "43|43"]],
  ["living", [0, 4, 5, 6], ["Comodă TV|Тумба ТВ", "2|2", "Da|Да", "50|50"]],
  [
    "mobila pentru copii",
    [0, 5, 4, 3],
    ["Pat|Кровать", "Da|Да", "Nu|Нет", "Lemn|Дерево"],
  ],
  [
    "mobila pentru oficiu",
    [0, 5, 4, 7],
    ["Birou|Письменный стол", "75|75", "2|2", "Da|Да"],
  ],
];
export const previewCatalog: typeof seed = {
  ...seed,
  products: seed.products.map((p) => {
    const [key, indices, values] = samples[p.id];
    return {
      ...p,
      features: indices.map((index, i) => ({
        name: presets[key][index],
        value: values[i],
      })),
    };
  }),
};
