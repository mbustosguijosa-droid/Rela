import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { getArtist, getArtistReleases, getRelated, getTopTracks, pool } from "./deezer";

export type QKind = "year" | "fromAlbum" | "first" | "whose" | "popular" | "listen";
export type Question = { kind: QKind; arg: string; options: string[]; cover: string | null };
export const QUIZ_LEN = 8;

const shuffle = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const NOISE = /\b(live|en vivo|directo|remix|rework|version|versión|edit|acoustic|acústic|instrumental|sped up|slowed|karaoke)/i;
/** Título sin paréntesis ni "feat." para no repetir el mismo disco con otro nombre. */
const base = (t: string) => t.replace(/\s*[\(\[].*?[\)\]]/g, "").replace(/\s+-\s+.*$/, "").trim().toLowerCase();

/** Crea un quiz del artista con sus discos y canciones reales. Devuelve preguntas y, aparte, las respuestas. */
export async function buildQuiz(artistId: number) {
  const [ar, releases, top, related] = await Promise.all([getArtist(artistId), getArtistReleases(artistId), getTopTracks(artistId, 15), getRelated(artistId, 6)]);
  if (!ar) return null;
  const albums = [...new Map(releases.filter((r) => r.release_date && !NOISE.test(r.title)).sort((a, b) => a.release_date!.localeCompare(b.release_date!)).map((r) => [base(r.title), r])).values()];
  const tracks = top.filter((t) => !NOISE.test(t.title));
  if (albums.length < 3 || tracks.length < 4) return { artist: ar, questions: [], answers: [] };
  const others = (await pool(related.slice(0, 5), 3, (r) => getTopTracks(r.id, 2))).flat().filter((t) => !tracks.some((x) => x.title.toLowerCase() === t.title.toLowerCase()));

  const audible = tracks.filter((t) => t.preview);
  const make: Record<QKind, () => { q: Question; a: number } | null> = {
    // Suenan 8 segundos: ¿qué canción es?
    listen: () => {
      if (audible.length < 4) return null;
      const tr = pick(audible); const wrong = shuffle(tracks.filter((x) => base(x.title) !== base(tr.title))).slice(0, 3).map((x) => x.title);
      if (wrong.length < 3) return null;
      const opts = shuffle([tr.title, ...wrong]); return { q: { kind: "listen", arg: tr.preview!, options: opts, cover: null }, a: opts.indexOf(tr.title) };
    },
    year: () => {
      const al = pick(albums); const y = Number(al.release_date!.slice(0, 4)); const now = new Date().getFullYear();
      const set = new Set([y]); for (const d of shuffle([-4, -3, -2, -1, 1, 2, 3])) { if (set.size === 4) break; if (y + d <= now && y + d > 1950) set.add(y + d); }
      const opts = shuffle([...set].map(String)); return { q: { kind: "year", arg: al.title, options: opts, cover: al.cover_medium }, a: opts.indexOf(String(y)) };
    },
    fromAlbum: () => {
      const tr = pick(tracks); const right = tr.album.title;
      const wrong = shuffle(albums.map((a) => a.title).filter((x) => base(x) !== base(right))).slice(0, 3);
      if (wrong.length < 3) return null;
      const opts = shuffle([right, ...wrong]); return { q: { kind: "fromAlbum", arg: tr.title, options: opts, cover: null }, a: opts.indexOf(right) };
    },
    first: () => {
      const four = shuffle(albums).slice(0, 4); if (four.length < 4 || new Set(four.map((a) => a.release_date)).size < 4) return null;
      const right = [...four].sort((x, y) => x.release_date!.localeCompare(y.release_date!))[0].title;
      const opts = shuffle(four.map((a) => a.title)); return { q: { kind: "first", arg: "", options: opts, cover: null }, a: opts.indexOf(right) };
    },
    whose: () => {
      if (others.length < 3) return null;
      const right = pick(tracks).title; const opts = shuffle([right, ...shuffle(others).slice(0, 3).map((t) => t.title)]);
      return { q: { kind: "whose", arg: ar.name, options: opts, cover: null }, a: opts.indexOf(right) };
    },
    popular: () => {
      const right = tracks[0].title; const wrong = shuffle(tracks.slice(4)).slice(0, 3).map((t) => t.title);
      if (wrong.length < 3) return null;
      const opts = shuffle([right, ...wrong]); return { q: { kind: "popular", arg: ar.name, options: opts, cover: null }, a: opts.indexOf(right) };
    },
  };
  const plan: QKind[] = shuffle(["listen", "listen", "listen", "year", "year", "fromAlbum", "fromAlbum", "first", "whose", "popular", "year", "fromAlbum"]);
  const questions: Question[] = []; const answers: number[] = []; const seen = new Set<string>();
  for (const k of plan) {
    if (questions.length >= QUIZ_LEN) break;
    for (let tries = 0; tries < 4; tries++) {
      const r = make[k](); if (!r) break;
      const key = r.q.kind === "first" ? r.q.options.slice().sort().join() : r.q.kind === "listen" ? "listen" + r.q.options[r.a] : r.q.kind + base(r.q.arg);
      if (seen.has(key) || new Set(r.q.options.map(base)).size < 4) continue;
      seen.add(key); questions.push(r.q); answers.push(r.a); break;
    }
  }
  return { artist: ar, questions, answers };
}

const secret = () => process.env.QUIZ_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "rela-local";
const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (p: string) => createHmac("sha256", secret()).update(p).digest("base64url");

/** Las respuestas viajan firmadas: el navegador no puede leerlas ni cambiarlas. */
export function sealAnswers(data: { u: string; a: number[]; ar: number; name: string; t: number }) {
  const n = randomBytes(12).toString("base64url");
  const key = createHmac("sha256", secret()).update("enc" + n).digest();
  const masked = data.a.map((x, i) => (x + key[i % key.length]) % 4);
  const p = b64(JSON.stringify({ ...data, a: masked, n })); return `${p}.${sign(p)}`;
}
export function openAnswers(token: string): { u: string; a: number[]; ar: number; name: string; t: number } | null {
  const [p, s] = token.split("."); if (!p || !s) return null;
  const want = sign(p); if (want.length !== s.length || !timingSafeEqual(Buffer.from(want), Buffer.from(s))) return null;
  try {
    const d = JSON.parse(Buffer.from(p, "base64url").toString());
    const key = createHmac("sha256", secret()).update("enc" + d.n).digest();
    return { ...d, a: (d.a as number[]).map((x, i) => (x - (key[i % key.length] % 4) + 8) % 4) };
  } catch { return null; }
}

/** Puntos: 100 por acierto y un extra por rapidez (si aciertas mucho). */
export const quizScore = (correct: number, total: number, seconds: number) => correct * 100 + Math.round(Math.max(0, 160 - seconds) * (correct / total) * 1.5);
