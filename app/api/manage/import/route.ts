import { XMLParser, XMLValidator } from "fast-xml-parser";
import Papa from "papaparse";
import { catalog, supabaseUrl } from "../../../db";
import { adminActor } from "../../../lib/admin";

const parser = new XMLParser({
  ignoreAttributes: true,
  processEntities: false,
  trimValues: true,
  parseTagValue: false,
  allowBooleanAttributes: false,
});
const normalizeKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9]/g, "");
const stringValue = (value: any): string => {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(stringValue).filter(Boolean).join(";");
  if (typeof value === "object") {
    const entries = Object.fromEntries(
      Object.entries(value).map(([key, child]) => [normalizeKey(key), stringValue(child)]),
    );
    const ro = entries.ro || entries.romanian || entries.md;
    const ru = entries.ru || entries.russian;
    if (ro || ru) return `${ro || ru}|${ru || ro}`;
    return "";
  }
  return String(value).trim();
};
const readField = (row: Record<string, any>, names: string[]) => {
  const normalized = new Map(
    Object.entries(row).map(([key, value]) => [normalizeKey(key), value]),
  );
  for (const name of names) {
    const value = stringValue(normalized.get(normalizeKey(name)));
    if (value) return value;
  }
  return "";
};
const productKeys = new Set(["product", "item", "productitem", "товар"]);
function extractRows(value: any): Record<string, any>[] {
  if (Array.isArray(value)) return value.filter((row) => row && typeof row === "object");
  if (!value || typeof value !== "object") return [];
  const fields = Object.keys(value).map(normalizeKey);
  if (fields.some((key) => ["title", "name", "productname", "producttitle"].includes(key)))
    return [value];
  for (const [key, child] of Object.entries(value)) {
    if (productKeys.has(normalizeKey(key))) {
      const rows = Array.isArray(child) ? child : [child];
      if (rows.length) return rows.filter((row) => row && typeof row === "object");
    }
  }
  for (const child of Object.values(value)) {
    const rows = extractRows(child);
    if (rows.length) return rows;
  }
  return [];
}
const localizedMatch = (candidate: string, value: string) => {
  const normalized = candidate.trim().toLocaleLowerCase();
  return value.split("|").some((part) => part.trim().toLocaleLowerCase() === normalized);
};

export async function POST(request: Request) {
  const actor=await adminActor(request);
  if (!actor) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return Response.json({ error: "Configurează Supabase înainte de import." }, { status: 503 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > 10 * 1024 * 1024)
      return Response.json({ error: "Alege un fișier XML/CSV de maximum 10 MB." }, { status: 400 });

    const name = file.name.toLowerCase();
    const text = await file.text();
    let sourceRows: Record<string, any>[] = [];
    if (name.endsWith(".csv")) {
      const parsed = Papa.parse<Record<string, any>>(text, {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (header) => header.trim(),
      });
      if (parsed.errors.length)
        return Response.json({ error: `CSV: ${parsed.errors[0].message}` }, { status: 400 });
      sourceRows = parsed.data;
    } else if (name.endsWith(".xml")) {
      if (/<!DOCTYPE|<!ENTITY/i.test(text))
        return Response.json({ error: "XML-ul nu poate conține declarații DOCTYPE/ENTITY." }, { status: 400 });
      const valid = XMLValidator.validate(text);
      if (valid !== true)
        return Response.json({ error: `XML invalid la poziția ${valid.err.line}:${valid.err.col}.` }, { status: 400 });
      sourceRows = extractRows(parser.parse(text));
    } else {
      return Response.json({ error: "Format acceptat: .xml sau .csv." }, { status: 415 });
    }

    if (!sourceRows.length)
      return Response.json({ error: "Nu am găsit produse. XML-ul trebuie să conțină elemente <product>, iar CSV-ul un antet title/name." }, { status: 400 });
    if (sourceRows.length > 5000)
      return Response.json({ error: "Importul este limitat la 5.000 de rânduri." }, { status: 413 });

    const current = await catalog();
    const byId = new Map(current.products.map((product) => [product.id, product]));
    const usedIds = new Set<number>();
    const reserved=new Set(sourceRows.map(row=>readField(row,["id","product_id","sku_id"])).filter(Boolean).map(Number));
    let nextId = Math.max(-1, ...current.products.map((product) => product.id)) + 1;
    const rows: any[] = [];
    let rejected = 0;

    sourceRows.forEach((source, index) => {
      const title =
        readField(source, ["title", "name", "product_name", "product_title", "model"]) ||
        (() => {
          const ro = readField(source, ["title_ro", "name_ro", "title_md"]);
          const ru = readField(source, ["title_ru", "name_ru"]);
          return ro || ru ? `${ro || ru}|${ru || ro}` : "";
        })();
      const errors: string[] = [];
      const warnings: string[] = [];
      if (!title) errors.push("Lipsește titlul produsului.");

      const rawCategory = readField(source, ["category_id", "category", "category_name", "categorie"]);
      let category = rawCategory.trim() ? Number(rawCategory) : Number.NaN;
      if (!Number.isSafeInteger(category) || !current.categories.some((item) => item.id === category)) {
        const matched = current.categories.find((item) => localizedMatch(rawCategory, item.title));
        category = matched?.id ?? -1;
      }
      if (category < 0) errors.push(`Categoria „${rawCategory || ""}” nu a fost găsită.`);

      const categorySubcategories = current.subcategories.filter((item) => item.category === category);
      const rawSubcategory = readField(source, ["subcategory_id", "subcategory", "subcategory_name", "subcategorie"]);
      let subcategory = rawSubcategory.trim() ? Number(rawSubcategory) : Number.NaN;
      if (!Number.isSafeInteger(subcategory) || !categorySubcategories.some((item) => item.id === subcategory)) {
        const matched = categorySubcategories.find((item) => localizedMatch(rawSubcategory, item.title));
        subcategory = matched?.id ?? (!rawSubcategory && categorySubcategories.length===1 ? categorySubcategories[0].id : -1);
      }
      if (subcategory < 0) errors.push("Categoria nu are o subcategorie validă.");

      const priceValue = Number(readField(source, ["price", "price_mdl", "pret", "price_value"]).replace(/\s/g, "").replace(",", "."));
      if (!Number.isFinite(priceValue) || priceValue <= 0) errors.push("Prețul trebuie să fie un număr pozitiv.");
      const rawId = readField(source, ["id", "product_id", "sku_id"]);
      const suppliedId = rawId ? Number(rawId) : null;
      if (suppliedId !== null && (!Number.isSafeInteger(suppliedId) || suppliedId < 0))
        errors.push("ID-ul trebuie să fie un număr întreg pozitiv.");
      while(reserved.has(nextId))nextId++;
      const id = suppliedId !== null && Number.isSafeInteger(suppliedId) ? suppliedId : nextId++;
      const existing = byId.get(id);
      if (usedIds.has(id)) errors.push(`ID-ul ${id} apare de mai multe ori în fișier.`);
      usedIds.add(id);

      const sample = existing;
      const sizes = readField(source, ["sizes", "size", "dimensions", "dimensiuni"]) || sample?.sizes || "";
      const colors = readField(source, ["colors", "color", "culori"]) || sample?.colors || "";
      const material = readField(source, ["material", "fabric", "materiale"]) || sample?.material || "";
      if(!sizes||!colors||!material)errors.push("Completează dimensiunile, culorile și materialul.");
      const rawStock = readField(source, ["stock_count", "stockcount", "quantity", "stock_qty", "inventory"]);
      const stockCount = rawStock ? Number(rawStock) : (existing?.stockCount ?? -1);
      if (!Number.isSafeInteger(stockCount) || stockCount < -1)
        errors.push("Stocul trebuie să fie -1 (de confirmat) sau un număr întreg pozitiv.");

      const rawImage = readField(source, ["image", "image_path", "picture"]);
      const rawDetail = readField(source, ["detail", "detail_image", "image_detail"]);
      const storagePrefix = `${supabaseUrl()}/storage/v1/object/public/novamobil-media/`;
      const validImage = (value: string) =>
        /^\/(?!\.\.)[\w./-]+\.(webp|png|jpe?g)$/i.test(value) ||
        value.startsWith(storagePrefix);
      if((rawImage&&!validImage(rawImage))||(!rawImage&&!existing))errors.push("Imaginea principală lipsește sau nu este autorizată.");
      if(rawDetail&&!validImage(rawDetail))errors.push("Imaginea de detaliu nu este autorizată.");
      if(!existing&&!rawDetail)warnings.push("Se folosește fotografia principală și pentru detaliu.");
      const product = {
        ...(sample || {}),
        id,
        title,
        category,
        subcategory,
        price: priceValue,
        image: rawImage || sample?.image || "",
        detail: rawDetail || sample?.detail || rawImage,
        sizes,
        material,
        colors,
        stock: readField(source, ["availability", "stock_text", "stock"]) || sample?.stock || "De confirmat|Уточняется",
        stockCount: Number.isSafeInteger(stockCount) ? stockCount : -1,
      };
      if (errors.length) rejected += 1;
      rows.push({ row: index + 1, id, title, action: existing ? "update" : "insert", product, errors, warnings });
    });

    return Response.json(
      { rows, rejected, accepted: rows.length - rejected, total: sourceRows.length },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[admin import] failed", error);
    const detail = error instanceof Error ? error.message : "Eroare neașteptată la import.";
    return Response.json({ error: detail.slice(0, 240) }, { status: 500 });
  }
}
