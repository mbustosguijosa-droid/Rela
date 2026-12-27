import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { creaCliente, creaCola, Ocupado, type Cache, type Pide } from "../lib/catalogo/cola.ts";
import { cancionesDe, creaMusicBrainz, eligeEdicion, encuentra, fechaEntera, numeroDe, tipoDe, type EdicionMB } from "../lib/catalogo/musicbrainz.ts";
import { claveCancion, claveDisco, comparaDiscos, emparejaCanciones, mismoArtista, versionDe } from "../lib/catalogo/normaliza.ts";
import { traduceNotas } from "../lib/notas.ts";
import { barrasDe, cuerpoTitulo, papelDe } from "../lib/portada.ts";
import type { Clase, Registro } from "../lib/catalogo/tipos.ts";

const real = JSON.parse(readFileSync(join(import.meta.dirname, "muestras/musicbrainz-motomami.json"), "utf8"));
const p = (...ts: (string | [string, number])[]) => ts.map((t) => (typeof t === "string" ? { title: t } : { title: t[0], duration: t[1] }));

test("títulos: tildes, colaboraciones y remasterizaciones no cambian la canción; un directo sí", () => {
  assert.equal(claveCancion("LA NOCHE DE ANOCHE (feat. Rosalía)"), claveCancion("La Noche de Anoche"));
  assert.equal(claveCancion("Malamente - Remastered 2020"), claveCancion("Malamente"));
  assert.equal(claveCancion("???"), "???");
  assert.equal(claveDisco("Abbey Road (Remastered)"), claveDisco("Abbey Road"));
  assert.notEqual(versionDe("Hentai (En directo)"), versionDe("Hentai"));
  assert.equal(versionDe("Hentai (Live)"), versionDe("Hentai - En vivo"));
  assert.ok(mismoArtista("ROSALÍA", "Rosalía")); assert.ok(mismoArtista("The Beatles", "Beatles")); assert.ok(mismoArtista("Rubén Blades", "Willie Colón & Rubén Blades")); assert.ok(!mismoArtista("Los Planetas", "Los Piratas"));
});

test("emparejar: reordenadas y repetidas por duración; ante la duda, nada", () => {
  assert.deepEqual(emparejaCanciones(p("Uno", "Dos", "Tres"), p("Tres", "Uno", "Dos")), [1, 2, 0]);
  assert.deepEqual(emparejaCanciones(p(["Interludio", 30], ["Interludio", 90]), p(["Interludio", 91], ["Interludio", 31])), [1, 0]);
  assert.deepEqual(emparejaCanciones(p("Alba (En directo)"), p("Alba")), [null]);
  assert.deepEqual(emparejaCanciones(p("Una cosa"), p("Otra distinta")), [null]);
});

test("un disco solo se cambia solo si TODAS sus canciones tienen pareja", () => {
  const a = { title: "Disco", artist: "Alguien", tracks: p("Uno", "Dos", "Tres") };
  assert.equal(comparaDiscos(a, { ...a, title: "Disco (Deluxe)", tracks: p("Uno", "Dos", "Tres", "Extra") }).estado, "auto");
  assert.equal(comparaDiscos(a, { ...a, tracks: p("Uno", "Dos") }).estado, "revisar");
  assert.equal(comparaDiscos(a, { ...a, artist: "Otra persona" }).estado, "no");
});

test("edición: se elige la que cuadra con las canciones de Rela; los vídeos no cuentan", () => {
  const ed = (id: string, n: number, extra: Partial<EdicionMB> = {}): EdicionMB => ({ id, title: "Disco", status: "Official", media: [{ format: "CD", tracks: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, title: `Canción ${i}`, position: i + 1 })) }], ...extra });
  const eds = [ed("aaaaaaa000000", 12), ed("bbbbbbb000000", 10), ed("ccccccc000000", 10)];
  assert.equal(eligeEdicion(eds)!.media![0].tracks!.length, 10);
  assert.equal(eligeEdicion(eds, { title: "Disco", artist: "?", tracks: Array.from({ length: 12 }, (_, i) => ({ title: `Canción ${i}` })) })!.id, "aaaaaaa000000");
  assert.equal(eligeEdicion([]), null);
  assert.equal(cancionesDe({ ...eds[0], media: [...eds[1].media!, { format: "DVD-Video", tracks: eds[0].media![0].tracks }] }).length, 10);
  assert.equal(fechaEntera("1979"), "1979-01-01"); assert.equal(fechaEntera("1979-06"), "1979-06-01"); assert.equal(fechaEntera(""), "");
  assert.equal(tipoDe({ "primary-type": "Album", "secondary-types": ["Compilation"] }), "compile");
  assert.ok(Number.isSafeInteger(numeroDe("ffffffff-ffff-ffff-ffff-ffffffffffff")));
});

const memoria = () => { const m = new Map<string, unknown>(); const c: Cache = { lee: async (k) => m.get(k), guarda: async (k, v) => { m.set(k, v); } }; return { m, c }; };
const red = (...rs: (number | object)[]) => { const vistas: RequestInit[] = []; let i = 0; const f = (async (_u: unknown, o: RequestInit) => { vistas.push(o); const r = rs[Math.min(i++, rs.length - 1)]; return typeof r === "number" ? new Response("{}", { status: r }) : new Response(JSON.stringify(r)); }) as typeof fetch; return { f, vistas }; };

test("cliente: insiste si está ocupado, no guarda fallos, y 404 no es lo mismo que «no contesta»", async () => {
  const { m, c } = memoria(), a = red(503, { bien: 1 });
  const pide = creaCliente({ quien: "X", agente: "Prueba/1", intervalo: 1, cache: c, pideRed: a.f });
  assert.deepEqual(await pide("u", { segundos: 60 }), { bien: 1 }); assert.equal(a.vistas.length, 2);
  await pide("u", { segundos: 60 }); assert.equal(a.vistas.length, 2); // sale de la caché
  assert.equal((a.vistas[0].headers as Record<string, string>)["user-agent"], "Prueba/1");
  assert.equal(await creaCliente({ quien: "X", agente: "", intervalo: 1, pideRed: red(404).f })("v"), null);
  const n = m.size; await assert.rejects(creaCliente({ quien: "X", agente: "", intervalo: 1, intentos: 1, cache: c, pideRed: red(503).f })("w", { segundos: 9 }), Ocupado); assert.equal(m.size, n);
});

test("cliente: la misma pregunta a la vez sale una sola vez, y sin respuesta vale la copia vieja", async () => {
  const a = red({ x: 1 }), pide = creaCliente({ quien: "X", agente: "", intervalo: 1, pideRed: a.f });
  await Promise.all([pide("u"), pide("u"), pide("u")]); assert.equal(a.vistas.length, 1);
  const vieja: Cache = { lee: async (_k, aun) => (aun ? { vieja: 1 } : undefined), guarda: async () => {} };
  assert.deepEqual(await creaCliente({ quien: "X", agente: "", intervalo: 1, intentos: 1, cache: vieja, pideRed: red(503).f })("u"), { vieja: 1 });
});

test("cola: respeta el intervalo y no deja esperando a nadie más de lo dicho", async () => {
  const turno = creaCola(40), t0 = Date.now(); await turno(); await turno(); await turno();
  assert.ok(Date.now() - t0 >= 75); await turno(); assert.equal(await turno(5), false);
});

const registroFalso = (): Registro & { ids: Map<string, number>; ediciones: Map<number, string> } => {
  const ids = new Map<string, number>(), ediciones = new Map<number, string>(); let n = 9_000_000_000_000;
  const k = (c: Clase, x: string) => `${c}:${x}`;
  return { ids, ediciones,
    aRela: async (c, xs) => new Map(xs.map((x) => { if (!ids.has(k(c, x))) ids.set(k(c, x), n++); return [x, ids.get(k(c, x))!]; })),
    aExternos: async (c, ns) => new Map([...ids].filter(([x, i]) => x.startsWith(c) && ns.includes(i)).map(([x, i]) => [i, x.slice(c.length + 1)])),
    aExterno: async (c, id) => { const x = [...ids].find(([y, i]) => i === id && y.startsWith(c + ":"))?.[0]; return x ? { externo: x.slice(c.length + 1), edicion: ediciones.get(id) ?? null } : null; } };
};

test("MusicBrainz con respuestas reales: buscar, abrir el disco con sus canciones y repetir sin que cambie nada", async () => {
  const reg = registroFalso(), pedidas: string[] = [], grupo = real.busqueda["release-groups"].find((g: { title: string; "primary-type": string }) => g["primary-type"] === "Album");
  const pide = (async (u: string) => {
    pedidas.push(u);
    if (u.includes("release-group?query")) return real.busqueda;
    if (u.includes("release?release-group")) return real.ediciones;
    if (/\/release\//.test(u)) return real.ediciones.releases.find((e: EdicionMB) => u.includes(e.id));
    return grupo;
  }) as Pide;
  const mb = creaMusicBrainz({ pide, pideLB: async () => { throw new Ocupado("LB"); }, registro: reg, portada: (id, artista) => `/api/portada/${artista ? "a" : ""}${id}` });
  const [d] = await mb.buscaDiscos("rosalia motomami", 5);
  assert.equal(d.title.toLowerCase(), "motomami"); assert.equal(d.record_type, "album"); assert.equal(d.cover_big, `/api/portada/${d.id}`); assert.ok(d.id >= 9_000_000_000_000);
  const a = (await mb.disco(d.id))!;
  assert.equal(a.tracks.data.length, 16); assert.equal(claveCancion(a.tracks.data[0].title), "saoko"); assert.ok(a.tracks.data.every((x) => x.duration > 0 && x.ext));
  assert.equal(new Set(a.tracks.data.map((x) => x.id)).size, 16);
  reg.ediciones.set(d.id, a.edicion!);
  assert.deepEqual((await mb.disco(d.id))!.tracks, a.tracks); assert.ok(pedidas.at(-1)!.includes(a.edicion!));
  // La ficha que ya hay en Rela encuentra su pareja completa
  const ref = { title: "MOTOMAMI", artist: "ROSALÍA", tracks: a.tracks.data.map((x) => ({ title: x.title.toUpperCase(), duration: x.duration + 1 })) };
  const e = (await encuentra(pide, ref))!;
  assert.equal(comparaDiscos(ref, { title: e.edicion!.title, artist: "Rosalía", tracks: cancionesDe(e.edicion!) }).estado, "auto");
});

test("MusicBrainz caído: las listas salen vacías y la ficha estricta avisa en vez de decir que no existe", async () => {
  const cae = (async () => { throw new Ocupado("MB"); }) as Pide, reg = registroFalso(); const id = (await reg.aRela("disco", ["m"])).get("m")!;
  const mb = creaMusicBrainz({ pide: cae, pideLB: cae, registro: reg, portada: String });
  assert.deepEqual(await mb.buscaDiscos("x", 5), []); assert.deepEqual(await mb.rankingDiscos(5, 0), []); assert.equal(await mb.disco(id), null);
  await assert.rejects(mb.disco(id, true), Ocupado); await assert.rejects(mb.buscaDiscos("x", 5, true), Ocupado);
});

test("las notas siguen a su canción si la lista cambia mientras el disco está abierto", () => {
  const r = { tracks: { 0: 9, 1: 7, 2: null }, fav: 1 };
  assert.deepEqual(traduceNotas(r, [11, 12, 13], [13, 11, 12]), { cambios: { tracks: { 1: 9, 2: 7, 0: null }, fav: 2 }, fuera: 0 });
  assert.deepEqual(traduceNotas(r, [11, 12, 13], [11, 13]), { cambios: { tracks: { 0: 9, 1: null } }, fuera: 2 }); // la 12 ya no está: ni la nota ni la favorita saltan a otra
  assert.deepEqual(traduceNotas(r, undefined, [1, 2, 3]).cambios, r);
  assert.deepEqual(traduceNotas({ tracks: { 30: 8 } }, [1, 2], [1, 2]).cambios, { tracks: { 30: 8 } });
});

test("la portada propia sale de las notas: una barra por canción y la mejor destacada", () => {
  const b = barrasDe([{ nota: 9.5 }, { nota: 4 }, { nota: null }]);
  assert.deepEqual(b.map((x) => x.pico), [true, false, false]); assert.ok(b[0].alto > b[1].alto && b[1].alto > b[2].alto);
  assert.ok(barrasDe([{ duracion: 100 }, { duracion: 200 }]).every((x) => !x.pico && !x.nota));
  assert.equal(barrasDe(Array(80).fill({ nota: 5 })).length, 27); assert.deepEqual(barrasDe([]), []);
  assert.equal(papelDe(5), papelDe(5)); assert.ok(new Set(Array.from({ length: 30 }, (_, i) => papelDe(9e12 + i).papel)).size >= 5);
  assert.ok(cuerpoTitulo("Supercalifragilístico") < 50);
});

test("cliente: con el servicio caído nadie espera de más, y durante el descanso ni se pregunta", async () => {
  const a = red(503), pide = creaCliente({ quien: "X", agente: "", intervalo: 1, intentos: 50, total: 120, descanso: 60_000, pideRed: a.f }), t0 = Date.now();
  await assert.rejects(pide("u"), Ocupado); assert.ok(Date.now() - t0 < 600);
  const n = a.vistas.length; await assert.rejects(pide("v"), Ocupado); assert.equal(a.vistas.length, n);
});
