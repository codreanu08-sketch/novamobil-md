import { z } from "zod";
import { adminActor, recordAdminAudit } from "../../../lib/admin";
import { db } from "../../../db";
const input = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1).max(150),
  phone: z.string().trim().max(45),
  email: z.union([z.email(), z.literal("")]),
  message: z.string().max(5000),
  stage: z.enum([
    "Nou",
    "În discuție",
    "Ofertă trimisă",
    "Câștigat",
    "Pierdut",
    "Spam",
    "Rezolvată",
  ]),
  follow_up: z.iso.date().nullable(),
  sales_plan: z
    .object({
      channel: z.string().max(80),
      action: z.string().max(200),
      supplier: z.string().max(150),
      rival: z.string().max(150),
      cost: z.number().int().min(0).max(99999999).nullable(),
      extra: z.number().int().min(0).max(99999999).nullable(),
      benchmark: z.number().int().min(0).max(99999999).nullable(),
    })
    .optional(),
  crm_notes: z.string().max(4000),
  value_mdl: z.number().int().min(0).max(99999999).nullable(),
});
export async function POST(req: Request) {
  const actor = await adminActor(req);
  if (!actor) return new Response(null, { status: 401 });
  const check = input.safeParse(await req.json().catch(() => null));
  if (!check.success) return new Response(null, { status: 400 });
  const { id, stage, ...rest } = check.data;
  const status =
    stage === "Spam"
      ? "Spam"
      : stage === "Nou"
        ? "Nou"
        : ["Câștigat", "Pierdut", "Rezolvată"].includes(stage)
          ? "Rezolvată"
          : "Contactată";
  const row = { ...rest, status, stage: stage === "Rezolvată" ? null : stage };
  const table = db().from("nova_leads");
  const { data, error } = await (
    id ? table.update(row).eq("id", id) : table.insert(row)
  )
    .select("*")
    .single();
  if (error) return new Response(null, { status: 409 });
  await recordAdminAudit(actor, "crm.save", "lead", data.id, { stage });
  return Response.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
