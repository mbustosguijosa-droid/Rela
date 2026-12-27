import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./supabase/env";
import { clip, H, ogFonts } from "./og";
import { barrasDe, cuerpoTitulo, papelDe } from "./portada";

/**
 * La portada que dibuja Rela: `/api/portada/123` es un disco y `/api/portada/a123` un artista.
 * El dibujo sale de la nota media de cada canción. No depende de quién mira, así que se guarda en la red de entrega.
 */
export async function dibujaPortada(clave: string): Promise<Response> {
  const m = /^(a?)(\d{1,16})$/.exec(clave); if (!m) return new Response(null, { status: 404 });
  const id = Number(m[2]), artista = !!m[1], env = supabaseEnv(), sb = env ? createClient(env.url, env.key, { auth: { persistSession: false } }) : null; // sin sesión: solo ve lo público
  type R = { title: string; artist_name: string; tracks: { id: number }[] };
  const { data: r } = sb ? await sb.from("releases").select("title, artist_name, tracks").eq(artista ? "artist_id" : "id", id).limit(1).maybeSingle<R>() : { data: null };
  let barras: ReturnType<typeof barrasDe> = [];
  if (sb && r && !artista) {
    const [{ data: ts }, { data: ns }] = await Promise.all([
      sb.from("catalog_tracks").select("position, duration").eq("release_id", id).not("position", "is", null),
      sb.from("track_ratings").select("track_index, score").eq("release_id", id).limit(5000),
    ]);
    const suma = new Map<number, [number, number]>();
    for (const n of ns ?? []) { const x = suma.get(n.track_index) ?? [0, 0]; suma.set(n.track_index, [x[0] + Number(n.score), x[1] + 1]); }
    const dura = new Map((ts ?? []).map((t) => [t.position, t.duration]));
    barras = barrasDe(r.tracks.map((_, i) => { const x = suma.get(i); return { duracion: dura.get(i), nota: x ? x[0] / x[1] : null }; }));
  }
  const { papel, tinta, realce } = papelDe(id), titulo = clip(r ? (artista ? r.artist_name : r.title) : "", 70), LADO = 600;
  return new ImageResponse(
    (
      <div style={{ width: LADO, height: LADO, display: "flex", position: "relative", background: papel, color: tinta, padding: 40 }}>
        {(artista || !barras.length) && [500, 380, 260, 120].map((d, i) => (
          <div key={d} style={{ position: "absolute", left: LADO * 0.62 - d / 2, top: LADO * 0.74 - d / 2, width: d, height: d, borderRadius: d, border: `${i === 3 ? 0 : 6}px solid ${tinta}`, background: i === 3 ? realce : "transparent" }} />
        ))}
        <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
          <div style={{ ...H, display: "flex", fontSize: cuerpoTitulo(titulo || "·"), fontWeight: 800, lineHeight: 0.98, letterSpacing: -2 }}>{titulo}</div>
          {!artista && r && <div style={{ display: "flex", fontSize: 28, marginTop: 14 }}>{clip(r.artist_name, 34)}</div>}
        </div>
        {barras.length > 0 && (
          <div style={{ position: "absolute", left: 40, right: 40, bottom: 40, height: 270, display: "flex", alignItems: "flex-end", borderBottom: `6px solid ${tinta}` }}>
            {barras.map((b, i) => <div key={i} style={{ flex: 1, margin: `0 ${barras.length > 16 ? 2 : 4}px`, height: Math.round(b.alto * 260), background: b.pico ? realce : tinta }} />)}
          </div>
        )}
      </div>
    ),
    // Un disco que aún no conocemos no lleva título: se guarda poco, para que lo coja en cuanto alguien lo abra
    { width: LADO, height: LADO, fonts: await ogFonts(), headers: { "cache-control": r ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" : "public, max-age=60, s-maxage=60" } },
  );
}

/** Una imagen lista para meter dentro de otra (tarjetas para compartir). La nuestra se dibuja aquí mismo, sin pedirla por la red. */
export async function imagenDe(u: string) {
  const m = /^\/api\/portada\/(\w+)$/.exec(u); if (!m) return u;
  const r = await dibujaPortada(m[1]);
  return `data:image/png;base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
}
