import type { Dict } from "@/lib/i18n";
import { en } from "@/lib/i18n-en";
import { pt } from "@/lib/i18n-pt";
import { mezcla } from "@/lib/idiomas";

export const t: Dict = mezcla(en, pt);
/** Componente vacío: está para que next/dynamic anuncie este archivo en la página. */
export default function Nada() { return null; }
