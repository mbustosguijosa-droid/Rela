import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "@/lib/supabase/env";
import { SITE } from "@/lib/site";

export const revalidate = 21600; // cada 6 horas

/** Mapa del sitio: páginas fijas, discos puntuados en Rela, sus artistas y los perfiles públicos. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed = ["", "/buscar", "/oidos", "/apuestas", "/quiz", "/jugar", "/gemelos", "/frecuencias", "/pasaporte", "/clubes", "/pro", "/privacidad", "/terminos", "/cookies", "/aviso-legal", "/borrar-cuenta"].map((p) => ({ url: `${SITE}${p}`, changeFrequency: "daily" as const, priority: p ? 0.6 : 1 }));
  const env = supabaseEnv(); if (!env) return fixed;
  const sb = createClient(env.url, env.key, { auth: { persistSession: false } });
  const [{ data: rels }, { data: people }] = await Promise.all([
    sb.from("releases").select("id, artist_id, cached_at").order("cached_at", { ascending: false }).limit(3000),
    sb.from("profiles").select("handle, created_at").not("handle", "like", "user\\_%").limit(3000),
  ]);
  const albums = (rels ?? []).map((r) => ({ url: `${SITE}/album/${r.id}`, lastModified: r.cached_at, changeFrequency: "weekly" as const, priority: 0.8 }));
  const artists = [...new Set((rels ?? []).map((r) => r.artist_id))].map((id) => ({ url: `${SITE}/artista/${id}`, changeFrequency: "weekly" as const, priority: 0.7 }));
  const profiles = (people ?? []).map((p) => ({ url: `${SITE}/u/${p.handle}`, changeFrequency: "weekly" as const, priority: 0.5 }));
  return [...fixed, ...albums, ...artists, ...profiles];
}
