import Delivery from "../Delivery";
import { initialDestination } from "../lib/delivery";
import { useState } from "react";
import { validZones, cityKey, type Zone } from "../lib/delivery";
const blank: Zone = {
  ro: "",
  ru: "",
  delivery: null,
  stairs: null,
  lift: null,
  assembly: null,
};
const rates = {
  delivery: "Transport / comandă",
  stairs: "Scări / etaj",
  lift: "Urcare cu lift / comandă",
  assembly: "Montaj / comandă",
};
export default function DeliveryEditor({
  zones,
  change,
  publish,
  enabled,
}: {
  zones: Zone[];
  change: (z: Zone[]) => void;
  publish: () => void;
  enabled: boolean;
}) {
  const [preview, setPreview] = useState(initialDestination);
  const [search, find] = useState("");
  const [limit, more] = useState(20);
  const matches = zones
    .map((z, i) => ({ z, i }))
    .filter(({ z }) => cityKey(z.ro + " " + z.ru).includes(cityKey(search)));
  function update(i: number, patch: Partial<Zone>) {
    change(zones.map((z, k) => (k === i ? { ...z, ...patch } : z)));
  }
  const valid = validZones(zones);
  return (
    <section className="admin-section zone-editor">
      <h2>Livrare și montaj · {zones.length} localități</h2>
      <p>
        Tarife în MDL întregi pentru întreaga comandă. Scările se calculează pe
        etaj. Liftul înlocuiește taxa pe scări. Lasă gol pentru confirmare
        telefonică sau scrie 0 pentru gratuit.
      </p>
      <p>
        Pentru localități cu același nume, include raionul. Numele în rusă este
        opțional.
      </p>
      <input
        type="search"
        placeholder="Caută localitatea"
        aria-label="Caută localitatea"
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      <button
        onClick={() => {
          find("");
          change([{ ...blank }, ...zones]);
        }}
      >
        + Adaugă localitate
      </button>
      <button className="green" disabled={!valid || !enabled} onClick={publish}>
        Salvează catalogul și tarifele
      </button>
      {!enabled && <p>Demo local · modificările nu se publică.</p>}
      {!valid && (
        <p role="alert">
          Verifică numele, dublurile și tarifele întregi între 0 și 100 000 MDL.
        </p>
      )}
      {valid && zones.length > 0 && (
        <details className="zone-preview">
          <summary>Testează tarifele înainte de publicare</summary>
          <p>Simulare cu produse de 1 000 MDL. Nu se creează nicio comandă.</p>
          <Delivery
            zones={zones}
            value={preview}
            change={setPreview}
            total={1000}
            ru={false}
          />
        </details>
      )}
      {matches.slice(0, limit).map(({ z, i }) => (
        <div className="zone-row" key={i}>
          <label>
            Localitate RO
            <input
              maxLength={100}
              value={z.ro}
              onChange={(e) => update(i, { ro: e.target.value })}
            />
          </label>
          <label>
            Localitate RU
            <input
              maxLength={100}
              value={z.ru}
              onChange={(e) => update(i, { ru: e.target.value })}
            />
          </label>
          {Object.entries(rates).map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="number"
                min={0}
                max={100000}
                step={1}
                placeholder="De confirmat"
                value={z[key as keyof Zone] ?? ""}
                onChange={(e) =>
                  update(i, {
                    [key]:
                      e.target.value === "" ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          ))}
          <button onClick={() => change(zones.filter((_, k) => k !== i))}>
            Elimină din schiță
          </button>
        </div>
      ))}
      {matches.length > limit && (
        <button onClick={() => more(limit + 20)}>Mai multe</button>
      )}
    </section>
  );
}
