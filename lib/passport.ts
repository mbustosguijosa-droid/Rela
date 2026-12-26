import { logTech } from "@/lib/log";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Concert = { id: string; user_id: string; artist_id: number; artist_name: string; picture_url: string | null; fans_at: number | null; venue: string; city: string; seen_on: string };

/** Sello "Lo vi en sala": el artista tenía menos de 100.000 fans cuando lo viste. */
export const smallRoom = (c: Pick<Concert, "fans_at">) => c.fans_at != null && c.fans_at < 100_000;

/** Conciertos de una persona, del más reciente al más antiguo (null si la tabla aún no existe). */
export async function getConcerts(sb: SupabaseClient, userId: string): Promise<Concert[] | null> {
  const { data, error } = await sb.from("concerts").select("*").eq("user_id", userId).order("seen_on", { ascending: false }).limit(300);
  if (error) { logTech("pasaporte", error); return null; }
  return data as Concert[];
}
