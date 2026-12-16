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
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Chisinau",
  }).format(new Date());
  const open = (x: Lead) => stages.indexOf(stage(x)) < 3;
  const due = (x: Lead) => open(x) && x.follow_up && x.follow_up <= today;
  const list = leads
    .filter(
      (x) =>
        (!filter || (filter === "due" ? due(x) : stage(x) === filter)) &&
        [x.name, x.email, x.phone, x.message, x.crm_notes]
          .join(" ")
          .toLowerCase()
          .replace(/\s/g, "")
          .includes(q.toLowerCase().replace(/\s/g, "")),
    )
    .sort((a, b) => (a.follow_up || "z").localeCompare(b.follow_up || "z"));
  async function save(f: FormData) {
    wait(true);
    say("");
    const row = {
      ...Object.fromEntries(f),
      id: edit?.id,
      follow_up: f.get("follow_up") || null,
      value_mdl: f.get("value_mdl") ? Number(f.get("value_mdl")) : null,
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
      <h2>CRM · clienți și solicitări</h2>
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
          <div className="pc-row">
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
              <option value="due">De contactat azi și restante</option>
              {stages.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="green" onClick={() => set({})}>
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
              <p>{x.message}</p>
              <p>{x.crm_notes}</p>
              <p className={due(x) ? "pc-alert" : ""}>
                {x.follow_up && "Revenire " + x.follow_up}{" "}
                {x.value_mdl != null && x.value_mdl + " MDL"}
              </p>
              <div className="pc-row">
                <button onClick={() => set(x)}>Editează fișa</button>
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
