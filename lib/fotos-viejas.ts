// Qué fotos del perfil sobran. Sin dependencias, para probarlo con `npm test`.
const nombre = (url: string | null | undefined) => url?.split(/[?#]/)[0].split("/").pop() ?? "";
const DIA = 86_400_000;

/**
 * De los archivos de una persona, los que ya no usa: los que acaba de sustituir y los que subió hace más de un día y no llegó a guardar.
 * Los recientes sin usar se quedan: puede que los tenga a medio elegir en otra pestaña.
 */
export function fotosQueSobran(archivos: string[], ahora: (string | null | undefined)[], antes: (string | null | undefined)[], hoy = Date.now()) {
  const usa = new Set(ahora.map(nombre)), usaba = new Set(antes.map(nombre));
  return archivos.filter((a) => {
    const subida = Number(/^(?:avatar|banner)-(\d{13})\.jpg$/.exec(a)?.[1]);
    return !usa.has(a) && (usaba.has(a) || (!!subida && hoy - subida > DIA));
  });
}
