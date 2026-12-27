// Mide cuántos discos reales tiene cada catálogo. Se corre a mano y no toca la base de datos:
//   node scripts/cobertura-catalogo.ts [carpeta-de-caché] [--sin-referencia]
// MusicBrainz va a una petición por segundo y las respuestas se guardan en disco: si se corta, sigue donde iba.
// La referencia es la tienda de Apple en España (título, fecha y lista de canciones), que no depende de Deezer.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { creaCliente, type Cache } from "../lib/catalogo/cola.ts";
import { cancionesDe, encuentra, nombreCredito } from "../lib/catalogo/musicbrainz.ts";
import { claveDisco, comparaDiscos, mismoArtista, parecido, type FichaCorta } from "../lib/catalogo/normaliza.ts";

const dir = process.argv[2] ?? ".cobertura"; mkdirSync(dir, { recursive: true });
const archivo = (k: string) => join(dir, createHash("sha1").update(k).digest("hex") + ".json");
const cache: Cache = {
  lee: async (k) => (existsSync(archivo(k)) ? JSON.parse(readFileSync(archivo(k), "utf8")) : undefined),
  guarda: async (k, v) => writeFileSync(archivo(k), JSON.stringify(v)),
};
const agente = process.env.CATALOGO_AGENTE || "RelaCatalogo/0.1 (catalog coverage test)";
let peticiones = 0; const estados: Record<string, number> = {};
const contada: typeof fetch = async (u, i) => { peticiones++; try { const r = await fetch(u, i); estados[r.status] = (estados[r.status] ?? 0) + 1; return r; } catch (e) { const k = (e as Error).name; estados[k] = (estados[k] ?? 0) + 1; throw e; } };
const mb = creaCliente({ quien: "MusicBrainz", agente, intervalo: 1500, intentos: 25, plazo: 30_000, cache, pideRed: contada });
const itunes = creaCliente({ quien: "iTunes", agente, intervalo: 5000, intentos: 20, plazo: 20_000, saturado: [403], cache });

type Apple = { results: { wrapperType: string; collectionId: number; collectionName: string; artistName: string; releaseDate?: string; trackName?: string; trackTimeMillis?: number; trackCount?: number; kind?: string }[] };
async function apple(artista: string, disco: string): Promise<FichaCorta | null> {
  for (const pais of ["ES", "MX", "US"]) {
    const r = await itunes<Apple>(`https://itunes.apple.com/search?term=${encodeURIComponent(`${artista} ${disco}`)}&entity=album&country=${pais}&limit=15`, { segundos: 1 });
    const c = (r?.results ?? []).filter((x) => mismoArtista(artista, x.artistName)).map((x) => ({ x, p: parecido(claveDisco(disco), claveDisco(x.collectionName)) - (/deluxe|anniversary|remix|super|live/i.test(x.collectionName) ? 0.1 : 0) }))
      .filter((y) => y.p >= 0.7).sort((a, b) => b.p - a.p)[0]?.x;
    if (!c) continue;
    const l = await itunes<Apple>(`https://itunes.apple.com/lookup?id=${c.collectionId}&entity=song&country=${pais}&limit=200`, { segundos: 1 });
    return { title: c.collectionName, artist: c.artistName, year: c.releaseDate?.slice(0, 10), tracks: (l?.results ?? []).filter((x) => x.kind === "song").map((x) => ({ title: x.trackName!, duration: Math.round((x.trackTimeMillis ?? 0) / 1000) })) };
  }
  return null;
}
async function portada(grupo: string) {
  const k = `caa:${grupo}`; const ya = await cache.lee(k); if (ya !== undefined) return ya as number;
  try { const r = await fetch(`https://coverartarchive.org/release-group/${grupo}/front-250`, { method: "HEAD", redirect: "manual", headers: { "user-agent": agente }, signal: AbortSignal.timeout(20_000) }); if (r.status < 500) await cache.guarda(k, r.status, 0); return r.status; } catch { return 0; }
}

const muestra = JSON.parse(readFileSync(new URL("./muestra-cobertura.json", import.meta.url), "utf8")) as Record<string, [string, string][]>;
const lista = Object.entries(muestra).flatMap(([grupo, ds]) => ds.map(([artista, disco]) => ({ grupo, artista, disco })));
// Apple primero para todos y en paralelo con MusicBrainz: son proveedores distintos, cada uno con su cola
const sin = process.argv.includes("--sin-referencia"); // solo MusicBrainz: la tienda de Apple corta enseguida desde servidores compartidos
const refs = lista.map((d) => sin ? Promise.resolve(undefined) : apple(d.artista, d.disco).catch(() => undefined));
const filas: Record<string, unknown>[] = [];
for (const [i, d] of lista.entries()) {
  const ref = await refs[i];
  const f: Record<string, unknown> = { ...d, apple: ref === undefined ? "error" : ref ? ref.tracks.length : null, fecha: ref?.year ?? null };
  try {
    const m = await encuentra(mb, ref ? { ...ref, title: ref.title } : { title: d.disco, artist: d.artista, tracks: [] })
      ?? (ref ? await encuentra(mb, { title: d.disco, artist: d.artista, tracks: ref.tracks }) : null);
    f.mb = m ? m.grupo.id : null;
    if (m) {
      const t = m.edicion ? cancionesDe(m.edicion) : [];
      f.canciones = t.length; f.ediciones = m.ediciones; f.conDuracion = t.filter((x) => x.duration).length;
      if (ref && t.length) { const v = comparaDiscos({ ...ref }, { title: m.edicion!.title, artist: nombreCredito(m.edicion!["artist-credit"]), tracks: t }); f.estado = v.estado; f.puntos = v.puntos; f.casadas = v.canciones.filter((x) => x != null).length; }
      f.caa = await portada(m.grupo.id);
    }
  } catch (e) { f.mb = "error"; f.error = (e as Error).message; }
  filas.push(f); console.log(JSON.stringify(f), JSON.stringify(estados));
}
writeFileSync(join(dir, sin ? "resultado-mb.json" : "resultado.json"), JSON.stringify(filas, null, 1));
const n = (g: string, v: (f: Record<string, unknown>) => boolean) => filas.filter((f) => (g === "total" || f.grupo === g) && v(f)).length;
console.table(Object.fromEntries([...Object.keys(muestra), "total"].map((g) => [g, {
  discos: n(g, () => true), apple: n(g, (f) => typeof f.apple === "number"), musicbrainz: n(g, (f) => !!f.mb && f.mb !== "error"), conCanciones: n(g, (f) => !!f.canciones),
  auto: n(g, (f) => f.estado === "auto"), revisar: n(g, (f) => f.estado === "revisar"), portadaCAA: n(g, (f) => typeof f.caa === "number" && f.caa >= 200 && f.caa < 400), sinRespuesta: n(g, (f) => f.mb === "error"),
}])));
console.log({ peticiones, estados });
