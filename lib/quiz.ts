import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { clavesDeFirma } from "./firma";
import { getArtist, getTopTracks } from "./deezer";

/**
 * AUX Battle: suenan 5 segundos de una canción del artista y hay que acertar cuál es entre 3.
 * Cada ronda se pide al servidor de una en una (no se puede escuchar la siguiente antes de tiempo)
 * y el tiempo lo mide el servidor. El estado de la partida viaja cifrado: el navegador no puede leerlo.
 */
export const ROUNDS = 10;
export const MIN_ROUNDS = 6;
export const CLIP_SECONDS = 5;
/** Lo que dura la pantalla de «acierto / fallo» antes de la siguiente ronda (no cuenta como tiempo). */
export const REVEAL_MS = 1600;
/** Hasta aquí, cuanto más rápido, más puntos; a partir de aquí solo cuenta el acierto. */
const FAST_MS = 8000;

export type Round = { clip: string; start: number; options: string[] };
type Track = { title: string; preview: string; cover: string };
type State = {
  g: string; u: string; ar: number; name: string;
  tracks: Track[]; rounds: { t: number; o: number[] }[]; // índices de pistas: respuesta + opciones
  picks: number[]; ms: number[]; pts: number[]; at: number; streak: number;
};

const NOISE = /\b(live|en vivo|directo|remix|rework|version|versión|edit|acoustic|acústic|instrumental|sped up|slowed|karaoke|intro|interlude|interludio|skit|outtakes?|demo|radio mix|extended)\b/i;
const base = (t: string) => t.replace(/\s*[\(\[].*?[\)\]]/g, "").replace(/\s+-\s+.*$/, "").trim().toLowerCase();
const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

// Sin ninguna clave, «rela-local» es pública: se podría hacer trampa, pero sin clave de servicio tampoco se guarda ninguna marca.
const keys = () => { const k = clavesDeFirma(process.env.QUIZ_SECRET); return (k.length ? k : ["rela-local"]).map((s) => createHash("sha256").update("aux:" + s).digest()); };
function seal(s: State) {
  const iv = randomBytes(12); const c = createCipheriv("aes-256-gcm", keys()[0], iv);
  const body = Buffer.concat([c.update(JSON.stringify(s)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
function open(token: string): State | null {
  const b = Buffer.from(String(token), "base64url"); if (b.length < 29) return null;
  // Las claves anteriores siguen abriendo las partidas empezadas antes de poner la nueva
  for (const k of keys()) try {
    const d = createDecipheriv("aes-256-gcm", k, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  } catch { /* no es de esta clave */ }
  return null;
}

const roundOf = (s: State, i: number): Round => {
  const r = s.rounds[i];
  // Un trozo al azar de los 30 s de muestra, sin pillar el final
  return { clip: s.tracks[r.t].preview, start: Math.floor(Math.random() * 18), options: r.o.map((k) => s.tracks[k].title) };
};

/** Puntos de una ronda: 100 por acertar, hasta +100 por rapidez y +15 por cada acierto seguido (máx. +60). */
export const roundPoints = (ok: boolean, ms: number, streak: number) =>
  ok ? 100 + Math.round(100 * Math.max(0, 1 - ms / FAST_MS)) + Math.min(streak - 1, 4) * 15 : 0;

/** Calificación final según los puntos por ronda. */
export function grade(score: number, rounds: number) {
  const r = score / Math.max(1, rounds);
  return r >= 205 ? "S" : r >= 170 ? "A" : r >= 130 ? "B" : r >= 80 ? "C" : "D";
}

/** Empieza una partida: elige las canciones y devuelve la primera ronda. */
export async function startAux(artistId: number, userId: string) {
  const [ar, top] = await Promise.all([getArtist(artistId), getTopTracks(artistId, 60)]);
  if (!ar) return null;
  const seen = new Set<string>(); const tracks: Track[] = [];
  for (const t of top) {
    const k = base(t.title);
    if (!t.preview || NOISE.test(t.title) || seen.has(k) || t.artist?.id !== ar.id) continue;
    seen.add(k); tracks.push({ title: t.title, preview: t.preview, cover: t.album?.cover_medium ?? "" });
  }
  if (tracks.length < MIN_ROUNDS) return { artist: ar, ok: false as const };
  const order = shuffle(tracks.map((_, i) => i)).slice(0, ROUNDS);
  const rounds = order.map((t) => ({ t, o: shuffle([t, ...shuffle(tracks.map((_, i) => i).filter((i) => i !== t)).slice(0, 2)]) }));
  const s: State = { g: randomBytes(9).toString("base64url"), u: userId, ar: ar.id, name: ar.name, tracks, rounds, picks: [], ms: [], pts: [], at: Date.now(), streak: 0 };
  return { artist: ar, ok: true as const, total: rounds.length, round: roundOf(s, 0), token: seal(s) };
}

export type AuxSummary = { correct: number; total: number; score: number; seconds: number; grade: string; recap: { title: string; cover: string; ok: boolean; ms: number }[] };

/** Responde la ronda actual. Devuelve si acertó, los puntos y la siguiente ronda (o el resumen final). */
export function answerAux(token: string, pick: number) {
  const s = open(token); if (!s) return null;
  const i = s.picks.length; if (i >= s.rounds.length || ![0, 1, 2].includes(pick)) return null;
  const now = Date.now(); const ms = Math.max(0, now - s.at);
  const r = s.rounds[i]; const ok = r.o[pick] === r.t;
  s.streak = ok ? s.streak + 1 : 0;
  const pts = roundPoints(ok, ms, s.streak);
  s.picks.push(pick); s.ms.push(ms); s.pts.push(pts); s.at = now + REVEAL_MS;
  const answer = r.o.indexOf(r.t); const right = s.tracks[r.t];
  const done = s.picks.length === s.rounds.length;
  const score = s.pts.reduce((a, b) => a + b, 0);
  const summary: AuxSummary | null = done ? {
    correct: s.rounds.filter((x, k) => x.o[s.picks[k]] === x.t).length, total: s.rounds.length, score,
    seconds: Math.round(s.ms.reduce((a, b) => a + b, 0) / 1000), grade: grade(score, s.rounds.length),
    recap: s.rounds.map((x, k) => ({ title: s.tracks[x.t].title, cover: s.tracks[x.t].cover, ok: x.o[s.picks[k]] === x.t, ms: s.ms[k] })),
  } : null;
  return {
    state: s, round: i, ok, answer, pts, score, streak: s.streak, cover: right.cover, title: right.title,
    next: done ? null : roundOf(s, i + 1), token: done ? null : seal(s), summary,
  };
}

/** ¿Es mejor esta partida que la guardada? Primero aciertos, luego menos tiempo, luego puntos. */
export const better = (a: { correct: number; seconds: number; score: number }, b: { correct: number; seconds: number; score: number } | null) =>
  !b || a.correct > b.correct || (a.correct === b.correct && (a.seconds < b.seconds || (a.seconds === b.seconds && a.score > b.score)));
