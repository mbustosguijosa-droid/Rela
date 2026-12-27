// Sonidos del cierre y del destape, sintetizados en el navegador: no se descarga ni suena nada de nadie.
// Apagados de serie. Solo suenan después de que la persona los active, y se recuerda.
import { tono } from "./cierre";

const KEY = "rela:tonos";
let ctx: AudioContext | null = null;
let ruido: AudioBuffer | null = null;

export const conSonido = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
/** Llamar desde un toque: los navegadores no dejan sonar nada antes. */
export function ponSonido(on: boolean) {
  try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch {}
  if (on) despierta(); else ctx?.suspend().catch(() => {});
}
export function despierta() {
  if (!conSonido()) return null;
  try { ctx ??= new AudioContext(); void ctx.resume().catch(() => {}); } catch { return null; }
  return ctx;
}

/** La nota de una canción. `en`, segundos desde ahora. */
export function toca(nota: number, en = 0, fuerza = 0.16) {
  const c = despierta(); if (!c) return;
  const t = c.currentTime + en, g = c.createGain(), f = tono(nota);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(fuerza, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
  g.connect(c.destination);
  for (const [k, v, tipo] of [[1, 1, "triangle"], [2, 0.28, "sine"], [3.01, 0.08, "sine"]] as const) {
    const o = c.createOscillator(), a = c.createGain(); o.type = tipo; o.frequency.value = f * k; a.gain.value = v; o.connect(a).connect(g); o.start(t); o.stop(t + 0.9);
  }
}
/** Papel: un soplo de ruido filtrado. Corto para cada diente del precinto, más largo para la funda. */
export function papel(dura = 0.06, fuerza = 0.2, hz = 2600) {
  const c = despierta(); if (!c) return;
  if (!ruido) { ruido = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = ruido; f.type = "bandpass"; f.frequency.value = hz * (0.8 + Math.random() * 0.4); f.Q.value = 0.8;
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random() * 0.5, dura + 0.02);
}
/** Golpe seco: el disco que entra, el sello que cae. */
export function golpe(fuerza = 0.4) {
  const c = despierta(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
  g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.24); papel(0.05, fuerza * 0.4, 900);
}

export const quieto = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export function vibra(p: number | number[]) { if (!quieto()) try { navigator.vibrate?.(p); } catch {} }
