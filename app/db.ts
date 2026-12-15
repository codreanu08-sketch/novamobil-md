import { createClient } from "@supabase/supabase-js";
import { seed, Catalog } from "./data";
export const db = () =>
  createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false },
  });
export async function catalog(): Promise<Catalog> {
  if (!process.env.SUPABASE_SECRET_KEY) return seed;
  const { data, error } = await db()
    .from("nova_catalog")
    .select("content")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  return data?.content || seed;
}
