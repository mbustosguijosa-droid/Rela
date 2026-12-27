"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { getViewer } from "@/lib/auth";
import { conEnlace, limpia, MAX_FRASE, MAX_MOTE, notasDeFuera, UUID } from "@/lib/choque";
import { getT } from "@/lib/i18n-server";
import { dentroDelLimite } from "@/lib/limite";
import { logTech } from "@/lib/log";
import { screen } from "@/lib/moderation";
import { abre, GALLETA, haySobres, huellaDe, miRespuesta, quienContesta, vistaSobre, type Vista } from "@/lib/sobres";
import { supabaseAdmin } from "@/lib/supabase/admin";

type No = { ok: false; error: string };
const no = async (que: "later" | "login" | "full" | "gone" | "notWhole" | "noLinks" | "empty" | "tooMany" | "tooFast"): Promise<No> => {
  const { t } = await getT();
  return { ok: false, error: que === "later" || que === "login" ? t.errors[que] : que === "tooFast" ? t.grow.tooFast : t.destape[que] };
};
const falla = async (e: { code?: string; message: string } | null): Promise<No> => {
  if (e?.message.includes("rate_limit")) return no("tooMany");
  if (e?.message.includes("sobre_lleno")) return no("full");
  logTech("sobres", e); return no("later");
};

/** Cierra el sobre con las notas que esta persona tiene guardadas ahora. No se fía de las que mande el navegador. */
export async function creaSobre(albumId: number): Promise<{ ok: true; codigo: string } | No> {
  const { sb, user } = await getViewer(); if (!sb || !user) return no("login");
  const admin = supabaseAdmin(), id = Number(albumId); if (!admin || !Number.isSafeInteger(id) || !(await haySobres())) return no("later");
  const [{ data: rel }, { data: ns, error }] = await Promise.all([
    sb.from("releases").select("title, artist_name, tracks").eq("id", id).maybeSingle(),
    sb.from("track_ratings").select("*").eq("user_id", user.id).eq("release_id", id),
  ]);
  if (error) return falla(error);
  const pistas = (rel?.tracks ?? []) as { title: string }[], mias = new Map((ns ?? []).map((x) => [x.track_index as number, x]));
  const notas = pistas.map((_, i) => (mias.has(i) ? Number(mias.get(i).score) : null));
  if (!rel || !pistas.length || notas.includes(null)) return no("notWhole");
  // `track_id` es la canción del catálogo propio; sin esa migración no viene y el sobre va por los títulos copiados
  const canciones = pistas.map((x, i) => ({ id: mias.get(i).track_id ?? null, title: x.title }));
  const { data: ya } = await admin.from("sobres").select("codigo, notas, canciones").eq("user_id", user.id).eq("release_id", id).order("created_at", { ascending: false }).limit(1);
  if (ya?.[0] && JSON.stringify(ya[0].notas) === JSON.stringify(notas) && ya[0].canciones.length === canciones.length) return { ok: true, codigo: ya[0].codigo };
  const codigo = randomBytes(12).toString("base64url");
  const { error: e } = await admin.from("sobres").insert({ codigo, user_id: user.id, release_id: id, titulo: rel.title.slice(0, 300), artista: rel.artist_name.slice(0, 300), canciones, notas });
  return e ? falla(e) : { ok: true, codigo };
}

/** Contestar o abrir sin puntuar. Solo cuenta la primera vez: quien repite recibe lo que ya tenía. */
export async function contesta(codigo: string, r: { notas: unknown; apuesta: unknown; mote: unknown } | "ciego"): Promise<{ ok: true; vista: Vista } | No> {
  if (!(await dentroDelLimite("sobre", 20, 60))) return no("tooFast");
  const a = await abre(String(codigo)); if (!a) return no("gone");
  const { s, admin, user } = a, listo = async () => { const vista = await vistaSobre(s.codigo); return vista ? { ok: true as const, vista } : no("gone"); };
  if (user?.id === s.user_id || (await miRespuesta(s.codigo))) return listo();
  const ciego = r === "ciego", notas = ciego ? null : notasDeFuera(r?.notas, s.notas.length);
  if (!ciego && !notas) return no("later");
  const k = ciego ? null : r.apuesta, apuesta = typeof k === "number" && Number.isInteger(k) && notas?.[k] != null ? k : null;
  const mote = ciego || user ? "" : limpia(r.mote, MAX_MOTE);
  if (mote && conEnlace(mote)) return no("noLinks");

  let huella: string | null = null;
  if (!user) {
    huella = (await quienContesta(s.codigo)).huella;
    if (!huella) {
      const azar = randomBytes(16).toString("hex"); huella = huellaDe(azar, s.codigo);
      (await cookies()).set(GALLETA, azar, { path: "/s", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 31536000 });
    }
  }
  const { data, error } = await admin.from("sobre_respuestas").insert({ sobre_id: s.id, user_id: user?.id ?? null, huella, notas, apuesta }).select("id").single();
  if (error && error.code !== "23505") return falla(error); // 23505: dos toques a la vez; vale el primero
  if (data && mote) {
    const { data: x } = await admin.from("sobre_textos").insert({ respuesta_id: data.id, clase: "mote", body: mote }).select("id").single();
    if (x) after(() => screen("sobre", x.id, mote, null));
  }
  return listo();
}

/** Una frase por lado: quien contesta se defiende y quien mandó replica. */
export async function escribe(codigo: string, respuesta: string, frase: string): Promise<{ ok: true; vista: Vista } | No> {
  if (!(await dentroDelLimite("sobre", 20, 60))) return no("tooFast");
  const a = await abre(String(codigo)); if (!a || !UUID.test(respuesta)) return no("gone");
  const body = limpia(frase, MAX_FRASE); if (!body) return no("empty"); if (conEnlace(body)) return no("noLinks");
  const emisor = a.user?.id === a.s.user_id;
  const { data: r } = emisor ? await a.admin.from("sobre_respuestas").select("id, notas").eq("sobre_id", a.s.id).eq("id", respuesta).maybeSingle() : { data: await miRespuesta(a.s.codigo) };
  if (!r || r.id !== respuesta || !r.notas) return no("gone");
  const { data, error } = await a.admin.from("sobre_textos").insert({ respuesta_id: r.id, user_id: a.user?.id ?? null, clase: emisor ? "replica" : "defensa", body }).select("id").single();
  if (error && error.code !== "23505") return falla(error);
  if (data) after(() => screen("sobre", data.id, body, a.user?.id ?? null));
  const vista = await vistaSobre(a.s.codigo); return vista ? { ok: true, vista } : no("gone");
}

/** Borrar: el sobre, quien lo mandó; una respuesta, cualquiera de los dos; una frase, quien la escribió. */
export async function borra(codigo: string, que: "sobre" | "respuesta" | "texto", id = ""): Promise<{ ok: true; vista: Vista | null } | No> {
  const a = await abre(String(codigo)); if (!a) return no("gone");
  const { admin, s, user } = a, emisor = user?.id === s.user_id;
  if (que === "sobre") {
    if (!emisor) return no("gone");
    const { error } = await admin.from("sobres").delete().eq("id", s.id); if (error) return falla(error);
    revalidatePath("/avisos"); return { ok: true, vista: null };
  }
  if (!UUID.test(id)) return no("gone");
  const mia = emisor ? null : await miRespuesta(s.codigo);
  if (!emisor && !mia) return no("gone");
  if (que === "respuesta") {
    const { error } = await admin.from("sobre_respuestas").delete().eq("sobre_id", s.id).eq("id", mia ? mia.id : id); if (error) return falla(error);
  } else {
    const { data: x } = await admin.from("sobre_textos").select("id, clase, respuesta_id").eq("id", id).maybeSingle();
    if (!x || (emisor ? x.clase !== "replica" : x.clase === "replica" || x.respuesta_id !== mia!.id)) return no("gone");
    const { data: r } = await admin.from("sobre_respuestas").select("id").eq("id", x.respuesta_id).eq("sobre_id", s.id).maybeSingle(); if (!r) return no("gone"); // de este sobre, no de otro
    const { error } = await admin.from("sobre_textos").delete().eq("id", id); if (error) return falla(error);
  }
  return { ok: true, vista: await vistaSobre(s.codigo) };
}
