import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { LegalDoc, RF } from "@/components/LegalDoc";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getT();
  return { title: t.footer.legal, description: lang === "es" ? "Quién está detrás de Rela Music y cómo contactar (LSSI-CE)." : "Who runs Rela Music and how to get in touch." };
}

const EMAIL = RF("email de contacto");
const C = {
  es: {
    title: "Aviso legal", updated: "Última actualización: diciembre de 2026",
    sections: [
      ["Titular de la web", [
        `<b>Titular:</b> ${RF("nombre y apellidos o razón social")}`,
        `<b>NIF/CIF:</b> ${RF("NIF")}`,
        `<b>Domicilio:</b> ${RF("dirección postal completa")}`,
        `<b>Email de contacto:</b> ${EMAIL}`,
        `<b>Datos registrales:</b> ${RF("Registro Mercantil (tomo, folio, hoja) o «no aplica» si eres persona física")}`,
      ]],
      ["Objeto", "Rela Music (en adelante, «Rela») es una web para puntuar discos canción a canción, escribir reseñas, seguir a otras personas y a artistas, y jugar con la música. Este aviso legal cumple el artículo 10 de la Ley 34/2002 de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE)."],
      ["Condiciones de uso", "Usar Rela supone aceptar los <a href=\"/terminos\">Términos de uso</a>. El tratamiento de datos personales se explica en la <a href=\"/privacidad\">Política de privacidad</a> y el uso de cookies y almacenamiento en la <a href=\"/cookies\">Política de cookies</a>."],
      ["Propiedad intelectual", "El diseño, el código, los textos y la marca Rela pertenecen a su titular. Los datos de discos, artistas y portadas proceden de la API de Deezer y pertenecen a sus respectivos titulares. Las reseñas y fotos que publican las personas usuarias son suyas. Las tipografías (Fraunces, Figtree y DM Mono) se usan bajo la licencia SIL Open Font License."],
      ["Responsabilidad", "Rela está en fase beta. Hacemos lo posible para que funcione bien, pero no garantizamos que esté siempre disponible ni libre de errores. No somos responsables del contenido de las webs externas a las que enlazamos (Spotify, Deezer, Genius, Google Traductor…) ni de lo que publiquen otras personas, aunque retiramos lo ilegal en cuanto lo sabemos."],
      ["Punto de contacto y denuncias", `Para avisarnos de contenido ilegal o que incumple las normas puedes usar el botón «Denunciar» de cada reseña o escribir a ${EMAIL}. Este es también el punto de contacto para autoridades y personas usuarias (Reglamento de Servicios Digitales, UE 2022/2065).`],
      ["Ley aplicable", "Este aviso se rige por la ley española. Si eres consumidor, puedes acudir a los tribunales de tu domicilio."],
    ],
  },
  en: {
    title: "Legal notice", updated: "Last updated: December 2026",
    sections: [
      ["Website owner", [
        `<b>Owner:</b> ${RF("full name or company name")}`,
        `<b>Tax ID (NIF/CIF):</b> ${RF("NIF")}`,
        `<b>Address:</b> ${RF("full postal address")}`,
        `<b>Contact email:</b> ${EMAIL}`,
        `<b>Registry details:</b> ${RF("Companies Register details, or “not applicable” for an individual")}`,
      ]],
      ["Purpose", "Rela Music (“Rela”) is a website to rate records track by track, write reviews, follow people and artists, and play music games. This notice complies with article 10 of Spanish Law 34/2002 (LSSI-CE)."],
      ["Terms", "Using Rela means accepting the <a href=\"/terminos\">Terms of use</a>. Personal data is covered in the <a href=\"/privacidad\">Privacy policy</a> and cookies and storage in the <a href=\"/cookies\">Cookie policy</a>."],
      ["Intellectual property", "Rela's design, code, copy and brand belong to its owner. Record, artist and cover data come from the Deezer API and belong to their owners. Reviews and photos posted by users are theirs. The typefaces (Fraunces, Figtree and DM Mono) are used under the SIL Open Font License."],
      ["Liability", "Rela is in beta. We do our best to keep it working, but we can't guarantee it will always be available or error-free. We're not responsible for external websites we link to or for what other people post, although we remove illegal content as soon as we know about it."],
      ["Point of contact and reports", `To report illegal content or content that breaks the rules, use the “Report” button on any review or write to ${EMAIL}. This is also the point of contact for authorities and users under the EU Digital Services Act (Regulation 2022/2065).`],
      ["Governing law", "This notice is governed by Spanish law. Consumers may go to the courts where they live."],
    ],
  },
} as const;

export default async function AvisoLegal() {
  const { lang } = await getT();
  const c = lang === "es" ? C.es : C.en;
  return <LegalDoc title={c.title} updated={c.updated} sections={c.sections} />;
}
