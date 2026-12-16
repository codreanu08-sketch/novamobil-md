import { randomUUID } from "node:crypto";
import { db } from "../../../db";
import { adminActor } from "../../../lib/admin";

const signatures: Record<string, (bytes: Uint8Array) => boolean> = {
  "video/mp4": b=>b.length>16&&String.fromCharCode(...b.slice(4,8))==="ftyp"&&/^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(String.fromCharCode(...b.slice(8,12))),
  "video/webm": b=>b.length>16&&[26,69,223,163].every((v,i)=>b[i]===v)&&String.fromCharCode(...b.slice(0,128)).includes("webm"),
  "image/webp": (b) =>
    b.length > 12 &&
    String.fromCharCode(...b.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  "image/png": (b) =>
    b.length > 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => b[i] === v),
  "image/jpeg": (b) => b.length > 3 && b[0] === 255 && b[1] === 216 && b[2] === 255,
};

export async function POST(request: Request) {
  const actor=await adminActor(request);
  if (!actor) return new Response(null, { status: 401 });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY)
    return new Response(null, { status: 503 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1 || file.size > 8 * 1024 * 1024)
      return Response.json({ error: "Fișierul trebuie să aibă maximum 8 MB." }, { status: 400 });

    const validate = signatures[file.type];
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!Object.hasOwn(signatures,file.type) || !validate || !validate(bytes))
      return Response.json({ error: "Acceptăm WebP, PNG, JPEG, MP4 sau WebM." }, { status: 415 });

    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const path = `catalog/${randomUUID()}.${extension}`;
    const storage = db().storage.from("novamobil-media");
    const { error } = await storage.upload(path, bytes, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) return Response.json({ error: "Încărcarea în Supabase Storage a eșuat." }, { status: 503 });

    return Response.json({ url: storage.getPublicUrl(path).data.publicUrl });
  } catch {
    return Response.json({ error: "Fișierul nu a putut fi procesat." }, { status: 400 });
  }
}
