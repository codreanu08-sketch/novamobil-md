import { useId } from "react";
import { Truck } from "lucide-react";
import { estimate, type Destination, type Zone } from "./lib/delivery";
export default function Delivery({
  zones,
  value: d,
  change,
  total,
  ru,
  checkout = false,
}: {
  zones: Zone[];
  value: Destination;
  change: (d: Destination) => void;
  total: number;
  ru: boolean;
  checkout?: boolean;
}) {
  const list = useId();
  const e = estimate(zones, d);
  const pending = ru ? "Стоимость уточняется" : "Cost de confirmat";
  const fee = (n: number | null) =>
    n === null ? pending : n.toLocaleString("fr-FR") + " MDL";
  return (
    <fieldset className="delivery-box nm-delivery">
      <legend>
        <Truck size={18} />
        {ru ? "Доставка и сборка" : "Livrare și montaj"}
      </legend>
      <label>
        {ru ? "Населённый пункт" : "Localitate"}
        <input
          list={list}
          autoComplete="address-level2"
          name="city"
          required={checkout}
          minLength={2}
          maxLength={100}
          placeholder={ru ? "Например, Оргеев" : "De exemplu, Orhei"}
          value={d.city}
          onChange={(ev) => change({ ...d, city: ev.target.value })}
        />
      </label>
      <datalist id={list}>
        {zones.map((z) => (
          <option key={z.ro} value={ru && z.ru ? z.ru : z.ro} />
        ))}
      </datalist>
      <label>
        {ru ? "Этаж" : "Etaj"}
        <select
          value={d.floor}
          onChange={(ev) =>
            change({
              ...d,
              floor: +ev.target.value,
              lift: +ev.target.value > 0 && d.lift,
            })
          }
        >
          <option value={0}>
            {ru ? "У входа / без подъёма" : "Parter / la intrare"}
          </option>
          {Array.from({ length: 50 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      {d.floor > 0 && (
        <label className="nm-check">
          <input
            type="checkbox"
            checked={d.lift}
            onChange={(ev) => change({ ...d, lift: ev.target.checked })}
          />
          {ru ? "Мебель помещается в лифт" : "Mobilierul încape în ascensor"}
        </label>
      )}
      <label className="nm-check">
        <input
          type="checkbox"
          checked={d.assembly}
          onChange={(ev) => change({ ...d, assembly: ev.target.checked })}
        />
        {ru ? "Добавить сборку" : "Adaugă montaj"}
      </label>
      <div className="delivery-costs" aria-live="polite">
        <div>
          {ru ? "Товары" : "Produse"}
          <b>{fee(total)}</b>
        </div>
        <div>
          {ru ? "Доставка" : "Transport"}
          <b>{fee(e.delivery)}</b>
        </div>
        {d.floor > 0 && (
          <div>
            {ru ? "Подъём" : "Ridicare la etaj"}
            <b>{fee(e.carrying)}</b>
          </div>
        )}
        {d.assembly && (
          <div>
            {ru ? "Сборка" : "Montaj"}
            <b>{fee(e.assembly)}</b>
          </div>
        )}
        <strong>
          {e.total === null
            ? ru
              ? "Итог уточним по телефону"
              : "Total de confirmat telefonic"
            : (ru ? "Итого ориентировочно" : "Total estimat") +
              " · " +
              fee(total + e.total)}
        </strong>
      </div>
      <p>
        {checkout
          ? ru
            ? "До применения промокода. "
            : "Înainte de aplicarea cuponului. "
          : ""}
        {ru
          ? "Расчёт за один заказ. Условия согласуем по телефону."
          : "Tarife pe comandă. Confirmăm condițiile telefonic."}
      </p>
    </fieldset>
  );
}
