export type Zone = {
  ro: string;
  ru: string;
  delivery: number | null;
  stairs: number | null;
  lift: number | null;
  assembly: number | null;
};
export type Destination = {
  city: string;
  floor: number;
  lift: boolean;
  assembly: boolean;
};
export const initialDestination: Destination = {
  city: "",
  floor: 0,
  lift: false,
  assembly: false,
};
export const cityKey = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
export function validZones(zones: Zone[] | undefined) {
  if (zones === undefined) return true;
  if (!Array.isArray(zones) || zones.length > 5000) return false;
  const seen = new Set<string>();
  return zones.every((z) => {
    if (
      !z ||
      typeof z.ro !== "string" ||
      typeof z.ru !== "string" ||
      z.ro.trim().length < 2 ||
      z.ro.length > 100 ||
      z.ru.length > 100 ||
      /[\r\n]/.test(z.ro + z.ru)
    )
      return false;
    const keys = new Set([cityKey(z.ro), cityKey(z.ru)].filter(Boolean));
    for (const k of keys) {
      if (seen.has(k)) return false;
      seen.add(k);
    }
    return [z.delivery, z.stairs, z.lift, z.assembly].every(
      (x) => x === null || (Number.isInteger(x) && x >= 0 && x <= 100000),
    );
  });
}
export function estimate(zones: Zone[], d: Destination) {
  const key = cityKey(d.city);
  const z = key
    ? zones.find((x) => cityKey(x.ro) === key || cityKey(x.ru) === key)
    : undefined;
  const delivery = z?.delivery ?? null;
  const carrying = !d.floor
    ? 0
    : d.lift
      ? (z?.lift ?? null)
      : z?.stairs == null
        ? null
        : z.stairs * d.floor;
  const assembly = d.assembly ? (z?.assembly ?? null) : 0;
  const total =
    delivery === null || carrying === null || assembly === null
      ? null
      : delivery + carrying + assembly;
  return { delivery, carrying, assembly, total };
}
export function serviceNote(d: Destination, e: ReturnType<typeof estimate>) {
  const fee = (n: number | null) => (n === null ? "de confirmat" : n + " MDL");
  return (
    "[Livrare] " +
    fee(e.total) +
    " · Transport " +
    fee(e.delivery) +
    " · " +
    (d.floor
      ? "Etaj " +
        d.floor +
        (d.lift ? " cu lift" : " pe scări") +
        " " +
        fee(e.carrying)
      : "Parter") +
    " · Montaj " +
    (d.assembly ? fee(e.assembly) : "nu")
  );
}
