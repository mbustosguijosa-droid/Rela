// Empareja los discos que ya hay en Rela con MusicBrainz sin perder ninguna nota (necesita la migración 017).
//   node --env-file=.env.local scripts/pasa-a-musicbrainz.ts            → solo dice qué haría
//   node --env-file=.env.local scripts/pasa-a-musicbrainz.ts --aplicar  → cambia los seguros («auto»)
// Añade --disco=123 para uno solo. Lo dudoso no se toca nunca: sale en la lista para mirarlo a mano.
// Cada cambio guarda copia: se deshace con `select catalog_undo_release(123)`.
import { createClient } from "@supabase/supabase-js";
import { creaCliente } from "../lib/catalogo/cola.ts";
import { cancionesDe, encuentra, fechaEntera, nombreCredito, tipoDe } from "../lib/catalogo/musicbrainz.ts";
import { comparaDiscos } from "../lib/catalogo/normaliza.ts";

const aplicar = process.argv.includes("--aplicar"), solo = process.argv.find((x) => x.startsWith("--disco="))?.slice(8);
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: clave, CATALOGO_AGENTE: agente } = process.env;
if (!url || !clave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY");
if (!agente) throw new Error("Falta CATALOGO_AGENTE: MusicBrainz pide el nombre de la app y un contacto de la app (no personal)");
const sb = createClient(url, clave, { auth: { persistSession: false } });
const pide = creaCliente({ quien: "MusicBrainz", agente, intervalo: 1100, intentos: 12, plazo: 30_000 });

const total: Record<string, number> = { auto: 0, revisar: 0, no: 0, error: 0 };
for (let desde = 0; ; desde += 200) {
  let q = sb.from("releases").select("id, title, artist_id, artist_name, tracks, catalog_tracks(position, duration)").eq("provider", "deezer").order("id").range(desde, desde + 199);
  if (solo) q = q.eq("id", Number(solo));
  const { data, error } = await q; if (error) throw new Error(error.message);
  let cambiados = 0;
  for (const r of data ?? []) {
    const dura = new Map((r.catalog_tracks as { position: number | null; duration: number | null }[]).map((t) => [t.position, t.duration]));
    const ref = { title: r.title, artist: r.artist_name, tracks: (r.tracks as { title: string }[]).map((t, i) => ({ title: t.title, duration: dura.get(i) ?? undefined })) };
    let estado = "no", nota = "";
    try {
      const m = ref.tracks.length ? await encuentra(pide, ref) : null;
      if (m?.edicion) {
        const pistas = cancionesDe(m.edicion), artista = nombreCredito(m.grupo["artist-credit"]), v = comparaDiscos(ref, { title: m.edicion.title, artist: artista, tracks: pistas });
        estado = v.estado; nota = `${v.puntos} · ${v.canciones.filter((x) => x != null).length}/${ref.tracks.length} canciones · https://musicbrainz.org/release/${m.edicion.id}`;
        if (estado === "auto" && aplicar) {
          const { error: e } = await sb.rpc("catalog_swap_release", {
            p_release: r.id, p_provider: "musicbrainz", p_external: m.grupo.id, p_edition: m.edicion.id, p_artist_external: m.grupo["artist-credit"]?.[0]?.artist.id ?? null, p_method: "auto", p_score: v.puntos,
            p_ficha: { title: m.grupo.title, artist_name: artista, record_type: tipoDe(m.grupo), release_date: fechaEntera(m.grupo["first-release-date"]) || null, cover_url: `/api/portada/${r.id}`, tracks: pistas.map((t) => ({ id: t.id, ext: t.ext, title: t.title, duration: t.duration })) },
            p_parejas: v.canciones.map((j, i) => ({ de: i, ext: pistas[j!].ext })),
          });
          if (e) { estado = "error"; nota = e.message; } else cambiados++;
        }
      }
    } catch (e) { estado = "error"; nota = (e as Error).message; }
    total[estado]++; console.log(`${estado.padEnd(8)} ${r.id} ${r.artist_name} — ${r.title}  ${nota}`);
  }
  desde -= cambiados; // los ya cambiados dejan de salir en la lista
  if (solo || (data?.length ?? 0) < 200) break;
}
console.log(total, aplicar ? "" : "(no se ha cambiado nada; con --aplicar se cambian los «auto»)");
