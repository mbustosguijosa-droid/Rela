// Secretos con los que el servidor firma enlaces, cifra partidas y tapa las IP. Sin dependencias, para probarlo con `npm test`.

/** Secreto propio de Rela. Con menos de 32 caracteres se podría adivinar probando: no se usa y /estado lo avisa. */
export const secretoPropio = () => { const s = (process.env.APP_SIGNING_SECRET ?? "").trim(); return s.length >= 32 ? s : null; };

/**
 * La primera clave es con la que se firma; las demás solo sirven para leer lo que se firmó antes de cambiar.
 * Sin APP_SIGNING_SECRET queda el esquema de siempre: la clave de servicio de Supabase.
 */
export const clavesDeFirma = (...antes: (string | undefined)[]) =>
  [...new Set([secretoPropio(), ...antes, process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.SUPABASE_SECRET_KEY])].filter((k): k is string => !!k);
