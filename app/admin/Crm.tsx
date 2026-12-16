"use client";
import { useState } from "react";
const stages = [
  "Nou",
  "În discuție",
  "Ofertă trimisă",
  "Câștigat",
  "Pierdut",
  "Spam",
  "Rezolvată",
];
type Lead = Record<string, any>;
const stage = (x: Lead) =>
  x.stage ||
  ({ Nouă: "Nou", Contactată: "În discuție" } as Record<string, string>)[
    x.status
  ] ||
  x.status ||
  "Nou";

const money = (v: number) => v.toLocaleString("ro-MD") + " MDL";
const channel = (x: Lead) => x.sales_plan?.channel || "Nespecificat";
function Margin({ value, plan }: { value: number | null; plan: Lead }) {
  if (value == null) return null;
  const gain = plan.cost == null ? null : value - plan.cost - (plan.extra ?? 0);
  const delta = plan.benchmark == null ? null : value - plan.benchmark;
  return (
    <>
      {gain != null && (
        <p className={gain < 0 ? "pc-alert" : ""}>
          <b>Marjă estimată · {money(gain)}</b>{" "}
          {value > 0 && "(" + ((100 * gain) / value).toFixed(1) + "%)"} ·
          înainte de taxe și cheltuieli fixe
        </p>
      )}
      {delta != null && (
        <p>
          {plan.rival || "Concurență"} · {money(plan.benchmark)} ·{" "}
          {delta === 0
            ? "același preț"
            : "oferta noastră e cu " +
              money(Math.abs(delta)) +
              (delta > 0 ? " mai mare" : " mai mică")}
        </p>
      )}
    </>
  );
}
export default function Crm({
  leads,
  token,
  change,
  quote,
}: {
  leads: Lead[];
  token: string;
  change: (x: Lead) => void;
  quote: (x: string) => void;
}) {
  const [edit, set] = useState<Lead | null>(null),
    [q, search] = useState(""),
    [filter, select] = useState(""),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  const [source, setSource] = useState("");
  const [draft, preview] = useState<Lead>({});
  function start(x: Lead) {
    set(x);
    preview({ ...x.sales_plan, value: x.value_mdl });
    say("");
  }
  function numbers(f: FormData) {
    const num = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
    return {
      cost: num("cost"),
      extra: num("extra"),
      benchmark: num("benchmark"),
      value: num("value_mdl"),
    };
  }
  const channels = Array.from(new Set(leads.map(channel))).sort();
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Chisinau",
  }).format(new Date());
  const open = (x: Lead) => stages.indexOf(stage(x)) < 3;
  const due = (x: Lead) => open(x) && x.follow_up && x.follow_up <= today;
  const list = leads
    .filter(
      (x) =>
        (!source || channel(x) === source) &&
        (!filter ||
          (filter === "missing"
            ? open(x) && !x.follow_up
            : filter === "due"
              ? due(x)
              : stage(x) === filter)) &&
        [
          x.sales_plan?.supplier,
          x.sales_plan?.action,
          x.sales_plan?.rival,
          x.name,
          x.email,
          x.phone,
          x.message,
          x.crm_notes,
        ]
          .join(" ")
          .toLowerCase()
          .replace(/\s/g, "")
          .includes(q.toLowerCase().replace(/\s/g, "")),
    )
    .sort((a, b) => (a.follow_up || "z").localeCompare(b.follow_up || "z"));
  async function save(f: FormData) {
    wait(true);
    say("");
    const { value, ...amounts } = numbers(f);
    const plan = {
      ...amounts,
      ...Object.fromEntries(
        ["action", "supplier", "rival", "channel"].map((k) => [
          k,
          String(f.get(k) || "").trim(),
        ]),
      ),
    };
    for (const k of Object.keys(plan)) f.delete(k);
    const row = {
      sales_plan: plan,
      ...Object.fromEntries(f),
      id: edit?.id,
      follow_up: f.get("follow_up") || null,
      value_mdl: value,
    };
    try {
      let result = {
        ...edit,
        ...row,
        id: edit?.id || crypto.randomUUID(),
        created_at: edit?.created_at || new Date().toISOString(),
      };
      if (token) {
        const r = await fetch("/api/manage/crm", {
          method: "POST",
          headers: { Authorization: token, "Content-Type": "application/json" },
          body: JSON.stringify(row),
        });
        if (!r.ok) throw Error();
        result = await r.json();
      }
      change(result);
      set(null);
      say("Fișă salvată.");
      setSource("");
      search("");
      select("");
    } catch {
      say("Nu s-a salvat. Verifică datele și conexiunea.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="admin-section procurement">
      <h2>NovaMobil Sales Center</h2>
      <p>
        {leads.length} fișe încărcate · {leads.filter(due).length} reveniri azi
        sau restante ·{" "}
        {leads
          .filter(open)
          .reduce((a, x) => a + (x.value_mdl || 0), 0)
          .toLocaleString("ro-MD")}{" "}
        MDL potențial deschis
      </p>
      {!token && <p>Demo local. Datele nu se salvează pe server.</p>}
      <p role="status">{msg}</p>
      {edit ? (
        <form
          className="pc-block"
          onChange={(e) => preview(numbers(new FormData(e.currentTarget)))}
          onSubmit={(e) => {
            e.preventDefault();
            void save(new FormData(e.currentTarget));
          }}
        >
          {[
            ["name", "Nume", "text"],
            ["phone", "Telefon", "tel"],
            ["email", "Email", "email"],
            ["value_mdl", "Valoare estimată MDL", "number"],
            ["follow_up", "Revino la data", "date"],
          ].map(([k, l, type]) => (
            <label key={k}>
              {l}
              <input
                name={k}
                type={type}
                required={k === "name"}
                min={type === "number" ? 0 : undefined}
                max={type === "number" ? 99999999 : undefined}
                defaultValue={edit[k] ?? ""}
              />
            </label>
          ))}
          <label>
            Sursa solicitării
            <input
              name="channel"
              list="channels"
              maxLength={80}
              defaultValue={edit.sales_plan?.channel}
            />
            <datalist id="channels">
              {[
                "Facebook",
                "Instagram",
                "TikTok",
                "Google",
                "999.md",
                "Site",
                "Recomandare",
                "WhatsApp",
                "Viber",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
          </label>
          {[
            ["action", "Următoarea acțiune"],
            ["supplier", "Furnizor"],
            ["cost", "Cost de achiziție (MDL)"],
            ["extra", "Alte costuri directe (MDL, implicit 0)"],
            ["rival", "Concurent"],
            ["benchmark", "Preț concurent (MDL)"],
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                name={k}
                defaultValue={edit.sales_plan?.[k] ?? ""}
                maxLength={k === "action" ? 200 : 150}
                type={
                  ["cost", "extra", "benchmark"].includes(k) ? "number" : "text"
                }
                min={0}
                max={99999999}
              />
            </label>
          ))}
          <Margin value={draft.value} plan={draft} />
          <label>
            Etapă
            <select name="stage" defaultValue={stage(edit)}>
              {stages.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Solicitare
            <textarea name="message" defaultValue={edit.message} />
          </label>
          <label>
            Note interne
            <textarea
              name="crm_notes"
              maxLength={4000}
              defaultValue={edit.crm_notes}
            />
          </label>
          <button disabled={busy} className="green">
            Salvează fișa
          </button>
          <button disabled={busy} type="button" onClick={() => set(null)}>
            Anulează
          </button>
        </form>
      ) : (
        <>
          <details className="pc-block">
            <summary>Rezultate pe surse · ultimele 500 de fișe</summary>
            {channels.map((c) => {
              const group = leads.filter((x) => channel(x) === c);
              const won = group.filter((x) => stage(x) === "Câștigat");
              const known = won.filter(
                (x) => x.value_mdl != null && x.sales_plan?.cost != null,
              );
              return (
                <p key={c}>
                  <b>{c}</b> · {group.length} fișe · {won.length} câștigate ·{" "}
                  {group.filter(due).length} de contactat
                  {known.length > 0 &&
                    " · marjă estimată pentru " +
                      known.length +
                      " câștigate cu cost cunoscut · " +
                      money(
                        known.reduce(
                          (s, x) =>
                            s +
                            x.value_mdl -
                            x.sales_plan.cost -
                            (x.sales_plan.extra ?? 0),
                          0,
                        ),
                      )}
                </p>
              );
            })}
            {!channels.length && (
              <p>Adaugă prima solicitare pentru a compara sursele.</p>
            )}
          </details>
          <div className="pc-row">
            <select
              aria-label="Sursă"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            >
              <option value="">Toate sursele</option>
              {channels.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              placeholder="Caută în CRM"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <select
              value={filter}
              aria-label="Filtru CRM"
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Toate etapele</option>
              <option value="missing">Deschise fără dată de revenire</option>
              <option value="due">De contactat azi și restante</option>
              {stages.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="green" onClick={() => start({})}>
              Adaugă solicitare
            </button>
          </div>
          {list.map((x) => (
            <article className="pc-block" key={x.id}>
              <strong>
                {x.name} · {stage(x)}
              </strong>
              <p>
                {new Date(x.created_at).toLocaleDateString("ro-MD")} ·{" "}
                <a href={"tel:" + x.phone}>{x.phone}</a>{" "}
                <a href={"mailto:" + x.email}>{x.email}</a>
              </p>
              <p>
                {channel(x)}{" "}
                {x.sales_plan?.supplier && " · " + x.sales_plan.supplier}
              </p>
              <p>{x.message}</p>
              {open(x) && x.sales_plan?.action && (
                <strong>Pas următor · {x.sales_plan.action}</strong>
              )}
              <Margin value={x.value_mdl} plan={x.sales_plan || {}} />
              <p>{x.crm_notes}</p>
              <p className={due(x) ? "pc-alert" : ""}>
                {x.follow_up && "Revenire " + x.follow_up}{" "}
                {x.value_mdl != null && x.value_mdl + " MDL"}
              </p>
              <div className="pc-row">
                <button onClick={() => start(x)}>Editează fișa</button>
                <button onClick={() => quote(x.name)}>Creează ofertă</button>
              </div>
            </article>
          ))}
          {!list.length && <p>Nu există solicitări pentru selecția curentă.</p>}
        </>
      )}
    </section>
  );
}
