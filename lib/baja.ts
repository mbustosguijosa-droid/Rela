import { createHmac, timingSafeEqual } from "node:crypto";
import { clavesDeFirma } from "./firma.ts";

// Enlace para dejar el correo semanal sin iniciar sesión. Va firmado: nadie puede dar de baja a otra persona.
// Se firma con APP_SIGNING_SECRET. Los enlaces de antes, firmados con la clave de Supabase, valen mientras esa clave no cambie;
// después, la página manda a /avisos.

const firma = (id: string, k: string) => createHmac("sha256", k).update(`baja-resumen:${id}`).digest("base64url");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Código del enlace de una persona, o null si el servidor no tiene clave con la que firmar. */
export function codigoBaja(userId: string, k = clavesDeFirma()[0]) { return k ? `${userId}.${firma(userId, k)}` : null; }

/** De quién es el código, o null si no lo hemos firmado nosotros. */
export function leeBaja(codigo: unknown, k: string | string[] = clavesDeFirma()): string | null {
  if (typeof codigo !== "string") return null;
  const [id, f, ...sobra] = codigo.split(".");
  if (!UUID.test(id) || !f || sobra.length) return null;
  const a = Buffer.from(f);
  return [k].flat().some((x) => { if (!x) return false; const b = Buffer.from(firma(id, x)); return a.length === b.length && timingSafeEqual(a, b); }) ? id : null;
}
