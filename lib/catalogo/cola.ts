// Peticiones a catálogos con límite. Sin dependencias, para probarlo con `npm test`.

const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export class Ocupado extends Error { constructor(quien: string) { super(`${quien} no responde`); this.name = "Ocupado"; } }

/**
 * Turnos de uno en uno, separados por `intervalo`. En Vercel hay varios servidores a la vez y MusicBrainz cuenta por
 * dirección de salida: `turnoGlobal` (una función de la base de datos) reparte un único turno entre todos y dice cuánto esperar.
 */
export function creaCola(intervalo: number, turnoGlobal?: () => Promise<number | null>) {
  let siguiente = 0;
  return async function turno(maximo = Infinity) {
    const ahora = Date.now();
    const global = await turnoGlobal?.().catch(() => null);
    const cuando = global != null ? ahora + global : Math.max(ahora, siguiente);
    if (cuando - ahora > maximo) return false; // hay demasiada cola: quien espera prefiere un «prueba en un momento»
    if (global == null) siguiente = cuando + intervalo;
    if (cuando > ahora) await espera(cuando - ahora);
    return true;
  };
}

/** Lo más que se espera entre dos intentos si el servidor no dice otra cosa. */
const TOPE = 8000;

export type Cache = {
  /** Con `aunqueCaducada`, también lo viejo: sirve cuando el proveedor no contesta. */
  lee(clave: string, aunqueCaducada?: boolean): Promise<unknown | undefined>;
  guarda(clave: string, valor: unknown, segundos: number): Promise<void> };
export type Pide = <T>(url: string, op?: { segundos?: number; cuerpo?: unknown }) => Promise<T | null>;

export type OpcionesCliente = {
  quien: string; agente: string; intervalo: number; intentos?: number; maximo?: number; plazo?: number;
  /** Otros códigos que en ese proveedor también significan «vas muy deprisa» (Apple usa 403). */
  saturado?: number[];
  /** Lo más que puede tardar una petición con todos sus intentos: hay una persona esperando la página. */
  total?: number;
  /** Tras quedarse sin respuesta, cuánto tiempo no se vuelve a insistir (se tira de copia o se sigue sin ello). */
  descanso?: number;
  cache?: Cache; turnoGlobal?: () => Promise<number | null>; pideRed?: typeof fetch;
};

/**
 * Pide un JSON respetando la cola y el «vuelve luego» del servidor (503 y 429 con Retry-After).
 * null = no existe (404). Si no contesta, lanza `Ocupado`: nunca se confunde con «no existe» ni se guarda.
 */
export function creaCliente(o: OpcionesCliente): Pide {
  const turno = creaCola(o.intervalo, o.turnoGlobal);
  let hasta = 0; // en descanso hasta entonces
  const enVuelo = new Map<string, Promise<unknown>>();
  async function red<T>(url: string, cuerpo: unknown): Promise<T | null> {
    if (Date.now() < hasta) throw new Ocupado(o.quien);
    let motivo = ""; const fin = o.total ? Date.now() + o.total : Infinity;
    for (let i = 0; i < (o.intentos ?? 3) && Date.now() < fin; i++) {
      if (!(await turno(o.maximo))) throw new Ocupado(o.quien);
      let r: Response;
      try {
        r = await (o.pideRed ?? fetch)(url, {
          headers: { accept: "application/json", "user-agent": o.agente, ...(cuerpo ? { "content-type": "application/json" } : {}) },
          ...(cuerpo ? { method: "POST", body: JSON.stringify(cuerpo) } : {}), cache: "no-store", signal: AbortSignal.timeout(Math.max(1, Math.min(o.plazo ?? 8000, fin - Date.now()))),
        });
      } catch (e) { motivo = (e as Error).name; await espera(Math.max(0, Math.min(500 * 2 ** i, TOPE, fin - Date.now()))); continue; }
      if (r.status === 404) return null;
      if (r.ok) return (await r.json()) as T;
      motivo = String(r.status);
      if (r.status !== 429 && r.status < 500 && !o.saturado?.includes(r.status)) break; // la petición está mal: repetirla no la arregla
      const pide = Number(r.headers.get("retry-after")) * 1000;
      await espera(Math.min(Math.max(0, fin - Date.now()), Math.max(Number.isFinite(pide) ? Math.min(pide, 30_000) : 0, Math.min(500 * 2 ** i, TOPE))));
    }
    if (o.descanso) hasta = Date.now() + o.descanso;
    throw new Ocupado(`${o.quien} (${motivo})`);
  }
  return async function pide<T>(url: string, op: { segundos?: number; cuerpo?: unknown } = {}): Promise<T | null> {
    const clave = op.cuerpo ? `${url} ${JSON.stringify(op.cuerpo)}` : url;
    const guardado = await o.cache?.lee(clave).catch(() => undefined);
    if (guardado !== undefined) return guardado as T | null;
    let p = enVuelo.get(clave) as Promise<T | null> | undefined; // la página y su layout preguntan lo mismo a la vez
    if (!p) {
      p = red<T>(url, op.cuerpo).then(async (v) => { if (op.segundos) await o.cache?.guarda(clave, v, v === null ? Math.min(op.segundos, 3600) : op.segundos).catch(() => {}); return v; })
        .catch(async (e) => { const viejo = await o.cache?.lee(clave, true).catch(() => undefined); if (viejo !== undefined) return viejo as T | null; throw e; })
        .finally(() => enVuelo.delete(clave));
      enVuelo.set(clave, p);
    }
    return p;
  };
}
