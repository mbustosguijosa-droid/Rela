import type { SupabaseClient } from "@supabase/supabase-js";
import { cancelaSuscripciones } from "./billing";
import { isMissingTable, logTech } from "./log";
import { supabaseAdmin } from "./supabase/admin";

/* Llevarse los datos y borrar la cuenta. El id sale siempre de la sesión: estas funciones no se llaman con uno que mande el navegador. */

type Fila = Record<string, unknown>;
/** Lo que se lleva cada persona: tabla, columnas donde aparece ella y orden estable para leer por trozos. */
const TABLAS: [tabla: string, suya: string[], orden: string[]][] = [
  ["ratings", ["user_id"], ["release_id"]], ["track_ratings", ["user_id"], ["release_id", "track_index"]],
  ["reviews", ["user_id"], ["id"]], ["replies", ["user_id"], ["id"]], ["review_reactions", ["user_id"], ["review_id", "kind"]],
  ["follows", ["follower_id", "followee_id"], ["follower_id", "followee_id"]], ["artist_follows", ["user_id"], ["artist_id"]], ["blocks", ["user_id"], ["blocked_id"]],
  ["messages", ["sender_id", "recipient_id"], ["id"]], ["notifications", ["user_id"], ["id"]], ["ear_waves", ["from_id", "to_id"], ["from_id", "to_id"]],
  ["clubs", ["owner_id"], ["id"]], ["club_members", ["user_id"], ["club_id"]], ["club_messages", ["user_id"], ["id"]],
  ["bets", ["user_id"], ["id"]], ["concerts", ["user_id"], ["id"]], ["quiz_scores", ["user_id"], ["artist_id"]], ["challenges_done", ["user_id"], ["week"]],
  ["music_links", ["user_id"], ["user_id"]], ["now_playing", ["user_id"], ["user_id"]], ["music_snapshots", ["user_id"], ["user_id"]],
  ["subscriptions", ["user_id"], ["plan"]], ["billing", ["user_id"], ["user_id"]], ["pro_interest", ["user_id"], ["plan"]],
  ["push_subs", ["user_id"], ["endpoint"]], ["reports", ["reporter_id"], ["id"]],
  ["sobres", ["user_id"], ["id"]], ["sobre_respuestas", ["user_id"], ["id"]], ["sobre_textos", ["user_id"], ["id"]],
];
/** Claves y notas internas: no son datos de la persona o le darían a quien encuentre el archivo acceso a algo. */
const FUERA = ["p256dh", "auth", "note", "huella"];
const TROZO = 1000;

async function todas(sb: SupabaseClient, tabla: string, suya: string[], orden: string[], id: string): Promise<Fila[]> {
  const out: Fila[] = [];
  for (let de = 0; ; de += TROZO) {
    let q = sb.from(tabla).select("*");
    q = suya.length === 1 ? q.eq(suya[0], id) : q.or(suya.map((c) => `${c}.eq.${id}`).join(","));
    for (const o of orden) q = q.order(o);
    const { data, error } = await q.range(de, de + TROZO - 1);
    if (isMissingTable(error)) return out; // un archivo SQL sin ejecutar
    if (error) throw new Error(`${tabla}: ${error.message}`);
    out.push(...(data as Fila[]));
    if (data.length < TROZO) return out;
  }
}

/** Todo lo que Rela guarda de una persona, para que se lo lleve. Si una tabla falla, falla entero: una copia a medias engaña. */
export async function datosDe(sb: SupabaseClient, user: { id: string; email: string | null }) {
  const c = supabaseAdmin() ?? sb;
  const { data: perfil, error } = await c.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new Error(`profiles: ${error.message}`);
  const datos: Record<string, Fila[]> = {};
  for (const [tabla, suya, orden] of TABLAS.filter(([x]) => c !== sb || !x.startsWith("sobre"))) // los sobres solo los lee la clave secreta
    datos[tabla] = (await todas(c, tabla, suya, orden, user.id)).map((f) => Object.fromEntries(Object.entries(f).filter(([k]) => !FUERA.includes(k))));

  // Un archivo lleno de números no se entiende: se añade qué disco y qué @usuario es cada uno
  const filas = Object.values(datos).flat();
  const de = (...cols: string[]) => [...new Set(filas.flatMap((f) => cols.map((k) => f[k])).filter((x): x is string | number => !!x))];
  const nombres = async (tabla: string, cols: string, ids: (string | number)[]) => {
    const out: Record<string, Fila> = {};
    for (let i = 0; i < ids.length; i += 200) {
      const { data } = await c.from(tabla).select(cols).in("id", ids.slice(i, i + 200));
      for (const { id, ...r } of (data ?? []) as unknown as (Fila & { id: string })[]) out[id] = r;
    }
    return out;
  };
  const [discos, personas] = await Promise.all([
    nombres("releases", "id, title, artist_name", de("release_id", "album_id")),
    nombres("profiles", "id, handle", de("follower_id", "followee_id", "sender_id", "recipient_id", "blocked_id", "actor_id", "from_id", "to_id")),
  ]);
  return { app: "Rela Music", fecha: new Date().toISOString(), cuenta: { id: user.id, email: user.email }, perfil, ...datos, discos, personas };
}

export type Destino = { id: string; name: string; hereda: { id: string; quien: string } | null };
/** Qué pasa con cada club suyo si se va: lo hereda quien lleva más tiempo, o se cierra si no hay nadie más. */
export async function destinoDeClubes(sb: SupabaseClient, userId: string): Promise<Destino[]> {
  const { data: clubs, error } = await sb.from("clubs").select("id, name").eq("owner_id", userId).order("created_at");
  if (isMissingTable(error)) return [];
  if (error) throw new Error(`clubes: ${error.message}`);
  return Promise.all(clubs.map(async (c) => {
    const { data: m, error: e } = await sb.from("club_members").select("user_id").eq("club_id", c.id).neq("user_id", userId).order("joined_at").order("user_id").limit(1).maybeSingle();
    if (e) throw new Error(`clubes: ${e.message}`);
    if (!m) return { ...c, hereda: null };
    const { data: p, error: e2 } = await sb.from("profiles").select("handle").eq("id", m.user_id).single();
    if (e2) throw new Error(`clubes: ${e2.message}`);
    return { ...c, hereda: { id: m.user_id as string, quien: p.handle as string } };
  }));
}

type Admin = NonNullable<ReturnType<typeof supabaseAdmin>>;
async function traspasaClubes(admin: Admin, userId: string) {
  for (const c of await destinoDeClubes(admin, userId)) {
    if (!c.hereda) continue; // se cierra solo al borrar la cuenta
    // Primero el papel y luego el dueño: si se corta en medio, al repetir el club sigue saliendo como suyo
    const a = await admin.from("club_members").update({ role: "owner" }).eq("club_id", c.id).eq("user_id", c.hereda.id);
    const b = a.error ? a : await admin.from("clubs").update({ owner_id: c.hereda.id }).eq("id", c.id).eq("owner_id", userId);
    if (b.error) throw new Error(`clubes: ${b.error.message}`);
  }
}

/** Vacía su carpeta de Storage, con lo que haya dentro de otras carpetas. Supabase no deja borrar a quien aún tiene archivos. */
async function borraFotos(admin: Admin, carpeta: string): Promise<void> {
  const caja = admin.storage.from("media");
  for (let vuelta = 0; vuelta < 50; vuelta++) {
    const { data, error } = await caja.list(carpeta, { limit: 1000 });
    if (error) throw new Error(`fotos: ${error.message}`);
    if (!data.length) return;
    for (const f of data) if (!f.id) await borraFotos(admin, `${carpeta}/${f.name}`); // sin id = carpeta
    const archivos = data.filter((f) => f.id).map((f) => `${carpeta}/${f.name}`);
    if (archivos.length) { const { error: e } = await caja.remove(archivos); if (e) throw new Error(`fotos: ${e.message}`); }
  }
  throw new Error("fotos: siguen quedando archivos");
}

export type Paso = "clave" | "pago" | "clubes" | "fotos" | "cuenta";
/**
 * Borra la cuenta y todo lo suyo. Lo primero es dejar de cobrar: si no se puede, no se toca nada más.
 * Cada paso mira lo que hay y termina lo que falte, así que si se corta basta con repetirlo.
 */
export async function borraCuenta(userId: string): Promise<{ ok: true } | { ok: false; paso: Paso }> {
  const admin = supabaseAdmin();
  if (!admin) { logTech("borrar cuenta", "falta SUPABASE_SERVICE_ROLE_KEY en Vercel."); return { ok: false, paso: "clave" }; }
  const pasos: [Paso, () => Promise<unknown>][] = [
    ["pago", () => cancelaSuscripciones(admin, userId)],
    ["clubes", () => traspasaClubes(admin, userId)],
    ["fotos", () => borraFotos(admin, userId)],
    ["cuenta", async () => {
      // Sin 018_cuenta.sql, al menos las denuncias sobre el perfil; con él, la base de datos se lleva todas
      await admin.from("reports").delete().in("target_type", ["profile", "conversation"]).eq("target_id", userId);
      const { error } = await admin.auth.admin.deleteUser(userId); // y en cascada, todas sus filas
      if (error && error.status !== 404) throw new Error(`cuenta: ${error.message}`); // 404 = ya estaba borrada
    }],
  ];
  for (const [paso, hacer] of pasos) {
    try { await hacer(); } catch (e) { logTech(`borrar cuenta (se ha parado en «${paso}»)`, (e as Error).message); return { ok: false, paso }; }
  }
  return { ok: true };
}
