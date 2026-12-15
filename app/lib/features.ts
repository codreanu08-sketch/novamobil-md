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
