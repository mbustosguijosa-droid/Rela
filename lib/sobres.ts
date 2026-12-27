import { createHash } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { getViewer } from "./auth";
import { CODIGO, destapadas, type Nota } from "./choque";
import { isMissingTable, logTech } from "./log";
import { supabaseAdmin } from "./supabase/admin";

/*
 * El sobre. Las tablas de 019_sobres.sql no se leen por la API: todo pasa por aquí, con la clave secreta, y lo que sale
 * de `vistaSobre` ya está recortado a lo que esa persona puede ver. Las notas de quien manda no salen de este archivo
 * hasta que el otro ha puesto las suyas o ha elegido abrirlo sin puntuar.
 */

export const GALLETA = "sobre"; // número al azar de quien contesta sin cuenta
export const huellaDe = (azar: string, codigo: string) => createHash("sha256").update(`${azar}:${codigo}`).digest("hex");

export type Persona = { nombre: string; handle: string | null; avatar: string | null; acento: string | null };
export type Texto = { id: string; texto: string | null }; // null: oculto mientras se revisa
export type Respuesta = {
  id: string; quien: Persona | null; mote: Texto | null; at: string; ciego: boolean;
  /** Las de quien contesta y las de quien manda, canción a canción. Donde quien contesta no puso nota, la otra viene cerrada (null). */
  notas: Nota[]; suyas: Nota[]; apuesta: number | null;
  defensa: Texto | null; replica: Texto | null;
};
export type Vista = {
  codigo: string; semilla: number; discoId: number | null; titulo: string; artista: string; canciones: string[]; de: Persona;
  conCuenta: boolean;
} & (
  | { soy: "emisor"; notas: Nota[]; respuestas: Respuesta[]; ciegos: number }
  | { soy: "dentro"; respuesta: Respuesta }
  /** `previas`: lo que esta persona ya le había puesto al disco en su cuenta. */
  | { soy: "fuera"; previas: Nota[] | null }
);

type Fila = { id: string; codigo: string; user_id: string; release_id: number | null; titulo: string; artista: string; canciones: { id: number | null; title: string }[]; notas: number[] };
type FilaR = { id: string; user_id: string | null; huella: string | null; notas: Nota[] | null; apuesta: number | null; created_at: string; sobre_textos: { id: string; clase: string; body: string; hidden: boolean }[] };
type P = { id: string; handle: string; name: string; avatar_url: string | null; accent: string };

const persona = (p: P | undefined): Persona | null => (p ? { nombre: p.name || p.handle, handle: p.handle, avatar: p.avatar_url, acento: p.accent } : null);

/** ¿Está ejecutado 019_sobres.sql? Si no, el botón de mandar no sale. Se recuerda el sí; el no se vuelve a mirar. */
let hay = false;
export async function haySobres() {
  if (hay) return true;
  const admin = supabaseAdmin(); if (!admin) return false;
  const { error } = await admin.from("sobres").select("id").limit(0);
  if (error && !isMissingTable(error)) logTech("sobres", error);
  return (hay = !error);
}

/** El sobre y si quien mira puede verlo. null: no existe, está borrado o hay un bloqueo de por medio (y no se dice cuál). */
export const abre = cache(async (codigo: string) => {
  const admin = supabaseAdmin(); if (!admin || !CODIGO.test(codigo)) return null;
  const { data, error } = await admin.from("sobres").select("id, codigo, user_id, release_id, titulo, artista, canciones, notas").eq("codigo", codigo).maybeSingle<Fila>();
  if (error && !isMissingTable(error)) throw new Error(`sobre: ${error.message}`);
  if (!data) return null;
  const { user } = await getViewer();
  if (user && user.id !== data.user_id) {
    const { data: b, error: e } = await admin.from("blocks").select("user_id").or(`and(user_id.eq.${user.id},blocked_id.eq.${data.user_id}),and(user_id.eq.${data.user_id},blocked_id.eq.${user.id})`).limit(1);
    if (e) throw new Error(`sobre: ${e.message}`);
    if (b.length) return null;
  }
  return { admin, s: data, user };
});

/** Quién es para este sobre: su cuenta o la huella de su navegador. */
export async function quienContesta(codigo: string) {
  const [{ user }, jar] = await Promise.all([getViewer(), cookies()]);
  const azar = jar.get(GALLETA)?.value;
  return { user, huella: azar && /^[0-9a-f]{32}$/.test(azar) ? huellaDe(azar, codigo) : null };
}

export async function miRespuesta(codigo: string) {
  const a = await abre(codigo); if (!a) return null;
  const { user, huella } = await quienContesta(codigo);
  const o = [user && `user_id.eq.${user.id}`, huella && `huella.eq.${huella}`].filter(Boolean).join(","); if (!o) return null;
  const { data, error } = await a.admin.from("sobre_respuestas").select("*").eq("sobre_id", a.s.id).or(o).order("created_at").limit(1);
  if (error) throw new Error(`sobre: ${error.message}`);
  return (await conTextos(a.admin, data))[0] ?? null;
}
async function conTextos(admin: NonNullable<ReturnType<typeof supabaseAdmin>>, rs: Omit<FilaR, "sobre_textos">[]): Promise<FilaR[]> {
  if (!rs.length) return [];
  const { data, error } = await admin.from("sobre_textos").select("id, respuesta_id, clase, body, hidden").in("respuesta_id", rs.map((r) => r.id));
  if (error) throw new Error(`sobre: ${error.message}`);
  return rs.map((r) => ({ ...r, sobre_textos: data.filter((x) => x.respuesta_id === r.id) }));
}

const texto = (r: FilaR, clase: string): Texto | null => { const x = r.sobre_textos.find((y) => y.clase === clase); return x ? { id: x.id, texto: x.hidden ? null : x.body } : null; };
const vistaRespuesta = (s: Fila, r: FilaR, quien: Persona | null): Respuesta => ({
  id: r.id, quien, mote: texto(r, "mote"), at: r.created_at, ciego: !r.notas, notas: r.notas ?? s.notas.map(() => null), suyas: destapadas(s.notas, r.notas), apuesta: r.apuesta,
  defensa: texto(r, "defensa"), replica: texto(r, "replica"),
});

/** Lo único que llega a la página. */
export async function vistaSobre(codigo: string): Promise<Vista | null> {
  const a = await abre(codigo); if (!a) return null;
  const { admin, s, user } = a, PERFIL = "id, handle, name, avatar_url, accent";
  const { data: de } = await admin.from("profiles").select(PERFIL).eq("id", s.user_id).maybeSingle<P>(); if (!de) return null;
  const base = { codigo: s.codigo, semilla: s.release_id ?? 0, discoId: s.release_id, titulo: s.titulo, artista: s.artista, canciones: s.canciones.map((c) => c.title), de: persona(de)!, conCuenta: !!user };

  if (user?.id === s.user_id) {
    const [{ data, error }, { data: bl }] = await Promise.all([
      admin.from("sobre_respuestas").select("*").eq("sobre_id", s.id).order("created_at", { ascending: false }),
      admin.from("blocks").select("user_id, blocked_id").or(`user_id.eq.${user.id},blocked_id.eq.${user.id}`),
    ]);
    if (error) throw new Error(`sobre: ${error.message}`);
    const fuera = new Set((bl ?? []).flatMap((b) => [b.user_id, b.blocked_id])); fuera.delete(user.id);
    const rs = (await conTextos(admin, data)).filter((r) => !r.user_id || !fuera.has(r.user_id)), con = rs.filter((r) => r.notas);
    const ids = con.map((r) => r.user_id).filter(Boolean) as string[];
    const { data: ps } = ids.length ? await admin.from("profiles").select(PERFIL).in("id", ids) : { data: [] };
    return { ...base, soy: "emisor", notas: s.notas, ciegos: rs.length - con.length, respuestas: con.map((r) => vistaRespuesta(s, r, persona((ps as P[]).find((p) => p.id === r.user_id)))) };
  }
  const mia = await miRespuesta(codigo);
  if (mia) {
    const { data: yo } = mia.user_id ? await admin.from("profiles").select(PERFIL).eq("id", mia.user_id).maybeSingle<P>() : { data: null };
    return { ...base, soy: "dentro", respuesta: vistaRespuesta(s, mia, persona(yo ?? undefined)) };
  }
  let previas: Nota[] | null = null;
  if (user && s.release_id) {
    const { data } = await admin.from("track_ratings").select("track_index, score").eq("user_id", user.id).eq("release_id", s.release_id);
    if (data?.length) { previas = s.canciones.map(() => null); for (const x of data) if (x.track_index < previas.length) previas[x.track_index] = Number(x.score); }
  }
  return { ...base, soy: "fuera", previas };
}
