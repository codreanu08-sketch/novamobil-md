"use client";
import { useState } from "react";
import InlineHomeEditor from "../InlineHomeEditor";
import DeliveryEditor from "./DeliveryEditor";
import Seo from "./Seo";
import Reports from "./Reports";
import Campaign from "./Campaign";
import Integrations from "./Integrations";
import Operations from "./Operations";
import Orders from "./Orders";
import GalleryEditor from "./GalleryEditor";
import {extras} from "../lib/gallery";
import FeatureEditor from "./FeatureEditor";
import {validFeatures} from "../lib/features";
import SalesEditor from "./SalesEditor";
import Crm from "./Crm";
import Quote from "./Quote";
import {sheet} from "./sheet";
import Procurement from "./Procurement";
import { seed } from "../data";

const tabs = [
  ["analytics", "Statistici"],["reports","Rapoarte"],["seo","SEO"],
  ["products", "Produse"],
  ["procurement","Furnizori și marje"],
  ["categories", "Categorii"],
  ["subcategories", "Subcategorii"],
  ["delivery","Livrare și montaj"],
  ["orders", "Comenzi"],["operations","Operațiuni"],
  ["leads", "Sales Center · CRM"],["quote","Oferte PDF"],
  ["discounts", "Reduceri"],
  ["coupons", "Cupoane"],
  ["abandonedCarts", "Coșuri abandonate"],
  ["banners", "Bannere"],
  ["clients", "Clienți"],
  ["privacy", "Export și retenție"],
  ["settings", "Contacte magazin"],
] as const;
const imageFields = new Set(["image", "detail", "menuImage"]);
const time = (seconds: number) => {
  const n = Math.max(0, Math.round(seconds || 0));
  return n < 60 ? `${n} sec` : `${Math.floor(n / 60)} min ${n % 60} sec`;
};
const localDateTime = (value: string) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

export default function Admin() {
  const [email,setEmail]=useState(""),[password,setPassword]=useState("");
  const [individual,setIndividual]=useState(true);
  async function login(){
    if(!individual)return send();
    try{
      const response=await fetch("/api/manage/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      setPassword("");
      if(!response.ok){setMsg("Autentificare indisponibilă sau date incorecte. Verifică metoda de acces.");return}
      const credential="Bearer "+(await response.json()).access;
      setToken(credential);
      await send({},credential);
    }catch{setMsg("Conexiune indisponibilă.")}
  }
  const [client,chooseClient]=useState("");
  const [token, setToken] = useState(""),
    [tab, setTab] = useState("analytics"),
    [productSearch, setProductSearch] = useState(""),
    [data, setData] = useState<any>(),
    [msg, setMsg] = useState(""),
    [importRows, setImportRows] = useState<any[]>([]),
    [importName, setImportName] = useState(""),
    [importBusy, setImportBusy] = useState(false),
    [couponDraft, setCouponDraft] = useState({
      code: "",
      discount_percent: 10,
      min_total: 0,
      max_uses: "",
      expires_at: "",
      active: true,
    }),
    [retention, setRetention] = useState({ analyticsDays: 180, resolvedLeadDays: 365, cartDays: 90 });

  async function send(body = {}, credential=token) {
    const draft=(body as any).content?.products?.find((x:any)=>!validFeatures(x));
    if(draft){setMsg("Verifică filtrele produsului #"+draft.id+" în ambele limbi.");return}
    setMsg("Se încarcă…");
    try {
      const response = await fetch("/api/manage", {
        method: "POST",
        headers: { Authorization: credential, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMsg(
          response.status === 401
            ? "Acces refuzat sau sesiune expirată. Autentifică-te din nou."
            : result.error ||
              (response.status === 503
                ? "Configurează Supabase și rulează schema.sql."
                : "Operația nu a reușit; verifică datele și catalogul."),
        );
        return;
      }
      setData(result);
      setMsg("Date actualizate.");
    } catch {
      setMsg("Conexiune indisponibilă.");
    }
  }

  const content = data?.content || seed;
  const rows = content[tab] || [];
  const visibleRows = rows
    .map((row: any, rowIndex: number) => ({ row, rowIndex }))
    .filter(({ row }: any) => {
      if (tab !== "products" || !productSearch.trim()) return true;
      const query = productSearch.trim().toLocaleLowerCase();
      if(/^#\d+$/.test(query))return "#"+row.id===query;
      const category = content.categories.find((item: any) => item.id === row.category)?.title || "";
      return `${row.id} ${row.title} ${category}`.toLocaleLowerCase().includes(query);
    });
  const updateRows = (next: any[]) => {
    if(tab==="products"){
      const byId=new Map(next.map(x=>[x.id,x]));
      next=next.map(x=>x.sales?{...x,sales:{...x.sales,extras:x.sales.extras.filter((id:number)=>byId.has(id)),upgrade:byId.get(x.sales.upgrade)?.category===x.category?x.sales.upgrade:null}}:x);
    }
    setData({ ...data, content: { ...content, [tab]: next } });
    setMsg("Modificări nesalvate");
  };
  const moveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    updateRows(next);
  };
  const addRow = () => {
    const template =
      tab === "discounts"
        ? { id: 0, product: content.products[0]?.id ?? 0, percent: 10 }
        : (seed as any)[tab]?.[0];
    if (!template) return;
    const next = {
      ...template,
      id: Math.max(-1, ...rows.map((row: any) => row.id)) + 1,
    };
    if (tab === "categories") next.title = "Categorie nouă|Новая категория";
    if (tab === "subcategories") {
      next.title = "Subcategorie nouă|Новая подкатегория";
      next.category = content.categories[0]?.id ?? 0;
    }
    if (tab === "products") next.title = "Produs nou|Новый товар";
    updateRows([next, ...rows]);
  };

  async function upload(file: File, rowIndex: number, field: string) {
    const form = new FormData();
    form.append("file", file);
    setMsg("Imaginea se încarcă…");
    try {
      const response = await fetch("/api/manage/upload", {
        method: "POST",
        headers: { Authorization: token },
        body: form,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMsg(result.error || "Imaginea nu a putut fi încărcată.");
        return;
      }
      updateRows(
        rows.map((row: any, index: number) =>
          index === rowIndex ? { ...row, [field]: result.url } : row,
        ),
      );
      setMsg("Imagine încărcată. Salvează catalogul pentru publicare.");
    } catch {
      setMsg("Conexiune indisponibilă la încărcarea imaginii.");
    }
  }

  async function previewImport(file: File) {
    setImportName(file.name);
    setImportRows([]);
    setImportBusy(true);
    setMsg("Se analizează fișierul…");
    try {
      const form = new FormData();
      form.append("file", await sheet(file));
      const response = await fetch("/api/manage/import", {
        method: "POST",
        headers: { Authorization: token },
        body: form,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Importul nu a reușit.");
      setImportRows(result.rows || []);
      setMsg(`${result.accepted} produse valide, ${result.rejected} cu erori din ${result.total}.`);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Importul nu a reușit.");
    } finally {
      setImportBusy(false);
    }
  }

  function applyImport() {
    const valid = importRows.filter((item) => item.errors.length === 0);
    if (!valid.length) return;
    const byId = new Map(content.products.map((product: any) => [product.id, product]));
    for (const item of valid) byId.set(item.product.id, item.product);
    updateRows([...byId.values()]);
    setMsg(`${valid.length} produse importate în schiță. Apasă „Salvează catalogul” pentru a le publica.`);
    setImportRows([]);
    setImportName("");
  }

  const updateCoupon = (index: number, key: string, value: any) => {
    setData({
      ...data,
      coupons: data.coupons.map((coupon: any, i: number) =>
        i === index ? { ...coupon, [key]: value } : coupon,
      ),
    });
    setMsg("Modificări nesalvate");
  };

  async function exportData() {
    setMsg("Se pregătește exportul…");
    try {
      const response = await fetch("/api/manage/export", { headers: { Authorization: token } });
      if (!response.ok) throw new Error("Export indisponibil. Verifică migrarea Supabase.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `novamobil-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMsg("Export descărcat. Fișierul conține date personale; păstrează-l securizat.");
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Export indisponibil.");
    }
  }

  async function purgeOldData() {
    if (!window.confirm("Ștergem statisticile vechi, coșurile expirate și mesajele rezolvate conform perioadelor afișate? Comenzile nu se șterg.")) return;
    setMsg("Se aplică retenția…");
    try {
      const response = await fetch("/api/manage/retention", {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify({ ...retention, confirm: "PURGE_OLD_DATA" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Ștergerea nu a reușit.");
      setMsg(`Șterse: ${JSON.stringify(result.deleted)}. Comenzile au fost păstrate.`);
      await send();
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "Ștergerea nu a reușit.");
    }
  }

  return (
    <main className="wrap admin py-10">
      <a href="/ro">← NovaMobil.md</a>
      <h1>Administrare NovaMobil</h1>
      {!data ? (
        <form
          className="admin-login"
          onSubmit={(event) => {
            event.preventDefault();
            void login();
          }}
        >
          {individual?<><label>Email<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label>Parolă<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label></>:
          <label>
            Token administrator
            <input
              type="password"
              required
              autoComplete="current-password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          </label>
}
          <button type="button" onClick={()=>{setIndividual(!individual);setPassword("");setToken("");setMsg("")}}>{individual?"Acces cu token existent":"Acces cu email"}</button>
          <button className="green">Intră în panou</button>
          <button
            type="button"
            onClick={() => {
              setData({ content: seed, orders: [], leads: [], analytics: {} });
              setToken("");
              setTab("products");
            }}
          >
            Explorează demo local
          </button>
          <p>Tokenul este verificat server-side și nu se salvează în browser.</p>
        </form>
      ) : (
        <>
          <div className="admin-shell">
            {token && <InlineHomeEditor initial={content} token={token} onSaved={setData}/>}
            <nav className="admin-sidebar" role="tablist" aria-label="Administrare">
              <div className="admin-sidebar-brand">
                <strong>NovaMobil</strong>
                <small>Panou de control</small>
              </div>
              {tabs.map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? "is-active" : ""}
                  onClick={() => {if(key==="quote")chooseClient("");setTab(key)}}
                >
                  {label}
                </button>
              ))}
            <button
              className="admin-logout"
              onClick={() => {
                setToken("");
                setData(null);chooseClient("");
                setMsg("");
              }}
            >
              Ieși
            </button>
            </nav>
            <div className="admin-main">

          {tab === "delivery" && <DeliveryEditor zones={content.deliveryZones||[]} enabled={!!token}
            change={deliveryZones=>{setData({...data,content:{...content,deliveryZones}});setMsg("Tarife nesalvate")}}
            publish={()=>void send({content})}/>}
          {tab === "procurement" && <Procurement token={token} content={content} draft={products=>{setData((d:any)=>({...d,content:{...d.content,products}}));setMsg("Prețuri sau stocuri în schiță. Verifică Produse și salvează catalogul înainte de reîmprospătare.")}}/>}
          {tab === "analytics" && (
            <section className="admin-section">
              <div className="admin-heading">
                <div>
                  <h2>Trafic · ultimele 30 zile</h2>
                  <p>Date anonime, doar pentru vizitatorii care acceptă măsurarea.</p>
                </div>
                <button onClick={() => void send()}>Reîmprospătează</button>
              </div>
              <div className="admin-metrics">
                {[
                  ["Vizitatori unici", data.analytics?.visitors || 0],
                  ["Sesiuni", data.analytics?.sessions || 0],
                  ["Pagini văzute", data.analytics?.pageViews || 0],
                  ["Timp mediu", time(data.analytics?.avgDuration || 0)],
                  ["Mesaje primite", data.leads?.length || 0],
                ].map(([label, value]) => (
                  <article className="admin-metric" key={label}>
                    <small>{label}</small>
                    <strong>{value}</strong>
                  </article>
                ))}
              </div>
              <h3>Produse cele mai vizualizate</h3>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Produs</th><th>Vizualizări</th><th>Vizitatori</th></tr>
                  </thead>
                  <tbody>
                    {(data.analytics?.products || []).map((stat: any) => {
                      const product = content.products.find((row: any) => row.id === stat.productId);
                      return (
                        <tr key={stat.productId}>
                          <td>{product?.title?.split("|")[0] || `Produs #${stat.productId}`}</td>
                          <td>{stat.views}</td><td>{stat.visitors}</td>
                        </tr>
                      );
                    })}
                    {!data.analytics?.products?.length && (
                      <tr><td colSpan={3}>Încă nu există vizualizări cu acord.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <h3>Vizualizări pe zile</h3>
              <div className="admin-daily">
                {(data.analytics?.daily || []).map((day: any) => {
                  const max = Math.max(1, ...(data.analytics?.daily || []).map((x: any) => x.views));
                  return (
                    <div className="admin-day" key={day.day} title={`${day.day}: ${day.views}`}>
                      <span style={{ height: `${Math.max(3, (day.views / max) * 100)}%` }} />
                      <small>{day.day.slice(5)}</small>
                    </div>
                  );
                })}
                {!data.analytics?.daily?.length && <p>Graficul apare după primele vizite măsurate.</p>}
              </div>
              <p className="admin-note">Timpul este aproximativ și se contorizează numai cât pagina este activă.</p>
            </section>
          )}

          {tab==="settings"&&<Integrations token={token}/>}
          {tab==="seo"&&<Seo items={content.products} edit={id=>{setProductSearch("#"+id);setTab("products")}}/>}
          {tab==="reports"&&<Reports token={token} content={content}/>}
          {tab==="operations"&&<Operations token={token} orders={data.orders||[]}/>}
          {tab==="leads"&&<Crm leads={data.leads||[]} token={token} change={lead=>setData((d:any)=>({...d,leads:[lead,...(d.leads||[]).filter((x:any)=>x.id!==lead.id)]}))} quote={x=>{chooseClient(x);setTab("quote")}}/>}
          {tab==="quote"&&<Quote content={content} client={client} demo={!token||document.documentElement.dataset.demo==="true"}/>}
          {tab === "coupons" && (
            <section className="admin-section">
              <h2>Cupoane promoționale</h2>
              <form
                className="admin-record admin-fields"
                onSubmit={(event) => {
                  event.preventDefault();
                  void send({
                    coupon: {
                      ...couponDraft,
                      max_uses: couponDraft.max_uses === "" ? null : Number(couponDraft.max_uses),
                      expires_at: couponDraft.expires_at
                        ? new Date(couponDraft.expires_at).toISOString()
                        : null,
                    },
                  });
                  setCouponDraft({ code: "", discount_percent: 10, min_total: 0, max_uses: "", expires_at: "", active: true });
                }}
              >
                <label>Cod<input required minLength={3} maxLength={32} pattern="[A-Za-z0-9_-]+" value={couponDraft.code} onChange={(event) => setCouponDraft({ ...couponDraft, code: event.target.value.toUpperCase() })} /></label>
                <label>Reducere (%)<input type="number" min="1" max="80" required value={couponDraft.discount_percent} onChange={(event) => setCouponDraft({ ...couponDraft, discount_percent: Number(event.target.value) })} /></label>
                <label>Comandă minimă (MDL)<input type="number" min="0" required value={couponDraft.min_total} onChange={(event) => setCouponDraft({ ...couponDraft, min_total: Number(event.target.value) })} /></label>
                <label>Utilizări maxime<input type="number" min="1" placeholder="Nelimitat" value={couponDraft.max_uses} onChange={(event) => setCouponDraft({ ...couponDraft, max_uses: event.target.value })} /></label>
                <label>Expiră la<input type="datetime-local" value={couponDraft.expires_at} onChange={(event) => setCouponDraft({ ...couponDraft, expires_at: event.target.value })} /></label>
                <label className="checkout-consent"><input type="checkbox" checked={couponDraft.active} onChange={(event) => setCouponDraft({ ...couponDraft, active: event.target.checked })} /> Activ</label>
                <button className="green">Creează cupon</button>
              </form>
              {(data.coupons || []).map((coupon: any, index: number) => (
                <details className="admin-record" key={coupon.id}>
                  <summary>{coupon.code} · {coupon.discount_percent}% · folosit {coupon.used_count}/{coupon.max_uses ?? "∞"}</summary>
                  <div className="admin-fields">
                    {([
                      ["code", "Cod"],
                      ["discount_percent", "Reducere %"],
                      ["min_total", "Comandă minimă MDL"],
                      ["max_uses", "Utilizări maxime"],
                    ] as const).map(([field, label]) => (
                      <label key={field}>{label}<input type={field === "code" ? "text" : "number"} value={coupon[field] ?? ""} onChange={(event) => updateCoupon(index, field, field === "code" ? event.target.value.toUpperCase() : event.target.value === "" ? null : Number(event.target.value))} /></label>
                    ))}
                    <label>Expiră la<input type="datetime-local" value={localDateTime(coupon.expires_at)} onChange={(event) => updateCoupon(index, "expires_at", event.target.value ? new Date(event.target.value).toISOString() : null)} /></label>
                    <label className="checkout-consent"><input type="checkbox" checked={coupon.active} onChange={(event) => updateCoupon(index, "active", event.target.checked)} /> Activ</label>
                  </div>
                  <button className="green" onClick={() => void send({ coupon: { ...coupon, expires_at: coupon.expires_at ? new Date(coupon.expires_at).toISOString() : null } })}>Salvează</button>
                  <button className="admin-remove" onClick={() => { if (window.confirm(`Ștergi cuponul ${coupon.code}?`)) void send({ couponDeleteId: coupon.id }); }}>Șterge cuponul</button>
                </details>
              ))}
              {!data.coupons?.length && <p>Nu sunt cupoane create.</p>}
            </section>
          )}

          {tab === "abandonedCarts" && (
            <section className="admin-section">
              <h2>Coșuri abandonate · {data.abandonedCarts?.filter((cart: any) => !cart.converted_at).length || 0}</h2>
              <p>Contactele sunt salvate numai cu acord separat pentru email sau SMS.</p>
              {(data.abandonedCarts || []).filter((cart: any) => !cart.converted_at).map((cart: any) => (
                <article className="admin-lead" key={cart.id}>
                  <div>
                    <strong>{cart.name || "Vizitator"}</strong>
                    {cart.email_consent && <p>{cart.email} · email acceptat {cart.email_sent_at ? "· trimis" : "· în așteptare"}</p>}
                    {cart.sms_consent && <p>{cart.phone} · SMS acceptat {cart.sms_sent_at ? "· trimis" : "· în așteptare"}</p>}
                    <p>{cart.items.length} poziții · ultima activitate {new Date(cart.updated_at).toLocaleString("ro-MD")}</p>
                  </div>
                </article>
              ))}
              {!data.abandonedCarts?.some((cart: any) => !cart.converted_at) && <p>Nu sunt coșuri abandonate.</p>}
              <p className="admin-note">Mesajele automate necesită provider și un cron securizat configurat separat.</p>
            </section>
          )}

          {tab === "privacy" && (
            <section className="admin-section">
              <h2>Export și retenție</h2>
              <p>Exportul include catalog, comenzi, contacte, coșuri, cupoane și statistici. Păstrează fișierul exportat în siguranță.</p>
              <button className="green" onClick={() => void exportData()}>Descarcă export JSON</button>
              <h3>Ștergere date vechi</h3>
              <p>Comenzile sunt păstrate; ștergerea afectează doar statisticile, mesajele rezolvate/spam și coșurile expirate.</p>
              <div className="admin-fields">
                {([
                  ["analyticsDays", "Retenție statistici (zile)"],
                  ["resolvedLeadDays", "Retenție mesaje rezolvate (zile)"],
                  ["cartDays", "Retenție coșuri (zile)"],
                ] as const).map(([key, label]) => (
                  <label key={key}>{label}<input type="number" value={retention[key]} onChange={(event) => setRetention({ ...retention, [key]: Number(event.target.value) })} /></label>
                ))}
              </div>
              <button className="admin-remove" onClick={() => void purgeOldData()}>Aplică retenția și șterge datele vechi</button>
            </section>
          )}

          {(tab === "orders" || tab === "clients") && (
            <Orders key={tab} clients={tab === "clients"} rows={data.orders || []} send={send} />
          )}

          {!(tab==="seo" || tab==="reports" || tab==="operations" || tab === "quote" || tab === "delivery" || tab === "procurement" || tab === "analytics" || tab === "leads" || tab === "orders" || tab === "clients" || tab === "coupons" || tab === "abandonedCarts" || tab === "privacy") && (
            <section className="admin-section">
              <div className="admin-heading">
                <div><h2>{tabs.find(([key]) => key === tab)?.[1]}</h2><p>Texte bilingve: Română|Русский.</p></div>
                <div className="flex gap-2">
                  {tab !== "settings" && <button onClick={addRow}>Adaugă</button>}
                  <button className="green" onClick={() => void send({ content })}>Salvează catalogul</button>
                </div>
              </div>
              {tab==="discounts"&&<Campaign token={token} content={content} change={updateRows}/>}
              {tab === "products" && (
                <section className="product-import">
                  <div>
                    <h3>Import produse · Excel, XML sau CSV</h3>
                    <p>Încarcă un fișier de maximum 10 MB. Produsele se verifică înainte de import; cele existente cu același ID se actualizează.</p>
                    <small>XLSX (prima foaie), XML și CSV: id, title/title_ro/title_ru, category_id, subcategory_id, price, sizes, material, colors, stockCount, image, detail. Folosește ID-urile categoriilor existente; Pentru produse noi sunt necesare dimensiunile, culorile, materialul și o imagine din magazin sau din spațiul media autorizat. Costurile interne se importă separat în Furnizori și marje.</small>
                  </div>
                  <div className="product-import-templates">
                    <a className="product-import-template" href="/product-import-template.csv" download>Descarcă model CSV</a>
                    <a className="product-import-template" href="/product-import-template.xml" download>Descarcă model XML</a>
                  </div>
                  <label className="product-import-file">
                    Alege XLSX/XML/CSV
                    <input type="file" accept=".xlsx,.xml,.csv,text/xml,text/csv,application/xml" disabled={importBusy} onChange={(event) => { const file = event.target.files?.[0]; if (file) void previewImport(file); event.currentTarget.value = ""; }} />
                  </label>
                  {importName && <strong>{importName}</strong>}
                  {!!importRows.length && (
                    <>
                      <p>{importRows.filter((item) => !item.errors.length).length} valide · {importRows.filter((item) => item.errors.length).length} respinse · total {importRows.length}</p>
                      <div className="product-import-preview">
                        {importRows.map((item) => (
                          <article key={`${item.row}-${item.id}`} className={item.errors.length ? "is-invalid" : ""}>
                            <strong>#{item.id} · {item.title || "Fără titlu"}</strong>
                            <span>{item.action === "update" ? "Actualizare" : "Produs nou"}</span>
                            {item.errors.map((error: string) => <small key={error}>{error}</small>)}
                            {item.warnings?.map((warning: string) => <small className="import-warning" key={warning}>{warning}</small>)}
                          </article>
                        ))}
                      </div>
                      <button className="green" disabled={!importRows.some((item) => !item.errors.length)} onClick={applyImport}>
                        Importă produsele valide în schiță
                      </button>
                    </>
                  )}
                </section>
              )}
              {tab === "products" && (
                <label className="admin-product-search">
                  Caută produs după nume, ID sau categorie
                  <input type="search" value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Ex.: Luna, 12, Paturi" />
                </label>
              )}
              {visibleRows.map(({ row, rowIndex }: any) => (
                <details className="admin-record" key={row.id} open={tab === "products" && (productSearch==="#"+row.id || rowIndex===0)}>
                  <summary>
                    {rowIndex + 1}. #{row.id} {row.title?.split("|")[0] || row.phone || `Produs ${row.product ?? ""}`}
                  </summary>
                  <div className="admin-fields">
                    {Object.entries(row).filter(([field])=>field!=="sales"&&field!=="features"&&field!=="gallery").map(([field, value]) => (
                      <label key={field}>
                        {field}
                        {field === "product" && (tab === "banners" || tab === "discounts") ? (
                          <select value={String(value)} onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, product: Number(event.target.value) } : item))}>
                            {content.products.map((product: any) => <option key={product.id} value={product.id}>{product.title.split("|")[0]}</option>)}
                          </select>
                        ) : field === "category" && tab === "products" ? (
                          <select value={String(value)} onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, category: Number(event.target.value) } : item))}>
                            {content.categories.map((category: any) => <option key={category.id} value={category.id}>{category.title.split("|")[0]}</option>)}
                          </select>
                        ) : field === "subcategory" && tab === "products" ? (
                          <select value={String(value)} onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, subcategory: Number(event.target.value) } : item))}>
                            {content.subcategories.filter((subcategory: any) => subcategory.category === row.category).map((subcategory: any) => <option key={subcategory.id} value={subcategory.id}>{subcategory.title.split("|")[0]}</option>)}
                          </select>
                        ) : (
                          <input
                            disabled={field === "id"}
                            type={typeof value === "number" ? "number" : "text"}
                            value={String(value ?? "")}
                            onChange={(event) => updateRows(rows.map((item: any, index: number) => index === rowIndex ? { ...item, [field]: typeof value === "number" ? Number(event.target.value) : event.target.value } : item))}
                          />
                        )}
                        {imageFields.has(field) && typeof value === "string" && (
                          <>
                            <img className="admin-image-preview" src={value} alt={`Previzualizare ${field}`} />
                            <input type="file" accept="image/webp,image/png,image/jpeg" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, rowIndex, field); }} />
                          </>
                        )}
                      </label>
                    ))}
                  </div>
                  {tab==="products"&&<GalleryEditor token={token} product={row} change={fn=>{
                    setData((prev:any)=>{if(!prev)return prev;
                    const old=prev.content||seed;
                    return {...prev,content:{...old,products:old.products.map((item:any)=>item.id===row.id?{...item,gallery:fn(extras(item))}:item)}}});
                    setMsg("Galerie nesalvată");
                  }}/>}
                  {tab==="products"&&<FeatureEditor product={row} products={rows} title={content.categories.find((c:any)=>c.id===row.category)?.title||""} change={features=>updateRows(rows.map((r:any,i:number)=>i===rowIndex?{...r,features}:r))}/>}
                  {tab==="products"&&<SalesEditor product={row} products={rows} change={sales=>updateRows(rows.map((r:any,i:number)=>i===rowIndex?{...r,sales}:r))}/>}
                  {(tab === "categories" || tab === "banners" || tab === "products") && (
                    <div className="admin-order-controls" aria-label="Ordine de afișare">
                      <button type="button" disabled={rowIndex === 0} onClick={() => moveRow(rowIndex, -1)}>↑ Mută mai sus</button>
                      <button type="button" disabled={rowIndex === rows.length - 1} onClick={() => moveRow(rowIndex, 1)}>↓ Mută mai jos</button>
                    </div>
                  )}
                  {tab !== "settings" && <button className="admin-remove" onClick={() => updateRows(rows.filter((_: any, index: number) => index !== rowIndex))}>Elimină din schiță</button>}
                </details>
              ))}
            </section>
          )}
            </div>
          </div>
        </>
      )}
      <p role="status" className="admin-status">{msg}</p>
    </main>
  );
}
