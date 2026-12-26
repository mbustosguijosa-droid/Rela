import { createHmac, timingSafeEqual } from "node:crypto";

// Enlace para dejar el correo semanal sin iniciar sesión. Va firmado: nadie puede dar de baja a otra persona.
// Si cambia la clave secreta, los enlaces de correos antiguos dejan de valer y la página manda a /avisos.

const clave = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "";
const firma = (id: string, k: string) => createHmac("sha256", k).update(`baja-resumen:${id}`).digest("base64url");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Código del enlace de una persona, o null si el servidor no tiene clave con la que firmar. */
export function codigoBaja(userId: string, k = clave()) { return k ? `${userId}.${firma(userId, k)}` : null; }

/** De quién es el código, o null si no lo hemos firmado nosotros. */
export function leeBaja(codigo: unknown, k = clave()): string | null {
  if (typeof codigo !== "string" || !k) return null;
  const [id, f, ...sobra] = codigo.split(".");
  if (!UUID.test(id) || !f || sobra.length) return null;
  const a = Buffer.from(f), b = Buffer.from(firma(id, k));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}
