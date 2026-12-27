// Presupuesto de peso: lo que cada página pide nada más entrar, comprimido. Si se pasa, falla.
// Uso, después de `npm run build`:  node scripts/presupuesto.mjs
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";

const PUERTO = 3199, BASE = `http://localhost:${PUERTO}`;
/** KB por página: código, estilos y letra precargada. Medido el 27-12-2026 más un pequeño margen. Subirlos es una decisión, no un arreglo. */
const TOPES = { "/": [305, 60, 120], "/buscar": [230, 60, 120], "/entrar": [280, 60, 120], "/privacidad": [230, 60, 120] };

const srv = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PUERTO)], { stdio: ["ignore", "ignore", "inherit"] });
process.on("exit", () => srv.kill());
for (let i = 0; ; i++) {
  try { await fetch(BASE + "/privacidad"); break; }
  catch { if (i > 60) throw new Error("El servidor no arranca"); await new Promise((r) => setTimeout(r, 500)); }
}

const pesos = new Map();
async function kb(url, comprimir = true) {
  if (!pesos.has(url)) {
    const r = await fetch(new URL(url, BASE)); if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const b = Buffer.from(await r.arrayBuffer()); pesos.set(url, (comprimir ? gzipSync(b) : b).length / 1024);
  }
  return pesos.get(url);
}
const suma = async (urls, c) => { let t = 0; for (const u of new Set(urls)) t += await kb(u, c); return t; };
let mal = false;
for (const [ruta, topes] of Object.entries(TOPES)) {
  const r = await fetch(BASE + ruta, { headers: { "accept-language": "es" } });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  const etiquetas = (await r.text()).match(/<(?:script|link)\b[^>]*>/g) ?? [];
  const de = (filtro, attr) => etiquetas.filter(filtro).map((e) => e.match(new RegExp(`${attr}="([^"]+)"`))?.[1]?.replaceAll("&amp;", "&")).filter((u) => u?.startsWith("/"));
  // noModule solo lo bajan navegadores muy viejos
  const js = [...de((e) => e.startsWith("<script") && !/nomodule/i.test(e), "src"), ...de((e) => /as="script"/.test(e), "href")];
  const v = [await suma(js), await suma(de((e) => /rel="stylesheet"/.test(e), "href")), await suma(de((e) => /as="font"/.test(e), "href"), false)];
  if (!js.length) throw new Error(`${ruta}: no se ha encontrado código; revisa el script`);
  console.log(ruta.padEnd(14), ["código", "estilos", "letra"].map((n, i) => { const pasa = v[i] > topes[i]; mal ||= pasa; return `${n} ${v[i].toFixed(0)}/${topes[i]} KB${pasa ? " SE PASA" : ""}`; }).join("  "));
}
process.exit(mal ? 1 : 0);
