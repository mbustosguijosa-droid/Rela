/** Dirección pública de la web (para el mapa del sitio). Se puede fijar con NEXT_PUBLIC_SITE_URL. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://rela-pink.vercel.app")).replace(/\/$/, "");
