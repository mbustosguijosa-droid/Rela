import "server-only";
import { headers } from "next/headers";

/* En cuanto se pinta un loading.tsx la respuesta ya ha salido con un 200 y no se puede cambiar a 404
   (guía «Streaming», The HTTP contract). Por eso la comprobación va en el layout de la ruta, por fuera de su
   loading.tsx, y no hay ningún loading.tsx en la raíz de app/: envolvería también a estos layouts. */

/** ¿Hace falta el 404 de verdad? Solo al pedir la página entera. Al navegar dentro de Rela, o al precargar un enlace, no se espera por nadie. */
const esDocumento = async () => { const d = (await headers()).get("sec-fetch-dest"); return !d || d === "document"; };

/**
 * true solo si se sabe a ciencia cierta que no existe (la búsqueda contesta null). Si falla o tarda, no se sabe:
 * la página sigue su curso y, si hace falta, enseña el error con reintento.
 */
export async function noExiste(busca: () => Promise<unknown>, espera = 2500): Promise<boolean> {
  if (!(await esDocumento())) return false;
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const tarda = new Promise<boolean>((r) => { reloj = setTimeout(() => r(false), espera); });
  try { return await Promise.race([busca().then((x) => x === null), tarda]); } catch { return false; } finally { clearTimeout(reloj); }
}
