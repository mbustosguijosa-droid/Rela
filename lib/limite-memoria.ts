// Límite de reserva, en la memoria del servidor. Sin dependencias, para probarlo con `npm test`.
const cuentas = new Map<string, { n: number; caduca: number }>();
const TOPE = 5000;

/** Suma una petición y dice si cabe. La ventana empieza con la primera y no se alarga por insistir. */
export function memoria(clave: string, max: number, segundos: number, ahora = Date.now()): boolean {
  const c = cuentas.get(clave);
  if (c && c.caduca > ahora) return ++c.n <= max;
  if (cuentas.size >= TOPE) for (const [k, v] of cuentas) if (v.caduca <= ahora || cuentas.size >= TOPE) cuentas.delete(k);
  cuentas.set(clave, { n: 1, caduca: ahora + segundos * 1000 });
  return max >= 1;
}
