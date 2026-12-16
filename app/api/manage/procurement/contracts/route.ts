import { adminActor, recordAdminAudit } from "../../../../lib/admin";
import { db } from "../../../../db";
import { z } from "zod";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const fail = (status: number) =>
  Response.json({ error: "Document indisponibil." }, { status, headers });
async function handle(req: Request) {
  const actor = await adminActor(req);
  if (!actor) return fail(401);
  const params = new URL(req.url).searchParams;
  const id = params.get("supplier"),
    file = params.get("file");
  if (!id || !z.string().uuid().safeParse(id).success) return fail(400);
  const client = db();
  const supplier = await client
    .from("nova_suppliers")
    .select("id")
    .eq("id", id)
    .single();
  if (!supplier.data) return fail(404);
  const bucket = client.storage.from("nova-supplier-contracts");
  if (req.method === "POST") {
    const size = Number(req.headers.get("content-length"));
    if (
      !size ||
      size > 5242880 ||
      req.headers.get("content-type") !== "application/pdf"
    )
      return fail(400);
    const bytes = Buffer.from(await req.arrayBuffer());
    if (
      bytes.length !== size ||
      bytes.subarray(0, 5).toString() !== "%PDF-" ||
      !bytes.subarray(-1024).includes("%%EOF")
    )
      return fail(400);
    const name = Date.now() + "-" + crypto.randomUUID() + ".pdf";
    const result = await bucket.upload(id + "/" + name, bytes, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (result.error) return fail(503);
    await recordAdminAudit(actor, "contract.upload", "supplier", id, {
      file: name,
    });
    return Response.json({ name }, { headers });
  }
  if (file) {
    if (!/^\d{13}-[a-f0-9-]{36}\.pdf$/.test(file)) return fail(400);
    const doc = await bucket.download(id + "/" + file);
    if (!doc.data) return fail(404);
    return new Response(doc.data, {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="contract-' + file + '"',
      },
    });
  }
  const list = await bucket.list(id, {
    limit: 100,
    sortBy: { column: "name", order: "desc" },
  });
  if (list.error) return fail(503);
  return Response.json(
    list.data.map((x) => x.name),
    { headers },
  );
}
export const GET = handle;
export const POST = handle;
