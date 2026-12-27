// Los seis idiomas juntos. Solo para el servidor y las pruebas: en el navegador, cada visita baja el suyo.
import { es, type Dict } from "./i18n";
import { en } from "./i18n-en";
import { fr } from "./i18n-fr";
import { pt } from "./i18n-pt";
import { it } from "./i18n-it";
import { de } from "./i18n-de";
import { mezcla, type Lang } from "./idiomas";

export { isLang, LANGS, LOCALE, type Lang } from "./idiomas";
export const DICTS: Record<Lang, Dict> = { es, en, fr: mezcla(en, fr), pt: mezcla(en, pt), it: mezcla(en, it), de: mezcla(en, de) };
