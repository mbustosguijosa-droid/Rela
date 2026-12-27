import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { LegalDoc } from "@/components/LegalDoc";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getT();
  return { title: t.footer.cookies, description: lang === "es" ? "Las cookies y el almacenamiento que usa Rela: solo técnicos y de preferencias, sin publicidad ni seguimiento." : "The cookies and storage Rela uses: only technical and preference ones, no ads or tracking." };
}

type Row = readonly [string, string, string, string, string];
const table = (head: Row, rows: readonly Row[]) =>
  `<div class="tbl" tabindex="0" role="region" aria-label="${head[0]}"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<td><code>${c}</code></td>`)).join("")}</tr>`).join("")}</tbody></table></div>`;

const C = {
  es: {
    title: "Política de cookies", updated: "Última actualización: diciembre de 2026",
    intro: "Rela solo usa cookies y almacenamiento del navegador <b>técnicos o de preferencias</b>, necesarios para que la web funcione como pides. No usamos cookies de publicidad, de perfiles ni de analítica. Por eso no te mostramos un banner de consentimiento: estas cookies están exentas según el artículo 22.2 de la LSSI-CE y la Guía sobre el uso de cookies de la AEPD.",
    sections: [
      ["Cookies", table(["Nombre", "Quién la pone", "Para qué", "Duración", "Tipo"], [
        ["sb-…-auth-token", "Rela (vía Supabase)", "Mantener tu sesión iniciada.", "Hasta que cierres sesión (máx. 400 días)", "Técnica, propia"],
        ["sp_state", "Rela", "Proteger la conexión con Spotify cuando la activas.", "10 minutos", "Técnica, propia"],
        ["lang", "Rela", "Recordar tu idioma.", "1 año", "Preferencia, propia"],
        ["theme", "Rela", "Recordar si quieres modo claro u oscuro.", "1 año", "Preferencia, propia"],
        ["accent", "Rela", "Recordar tu color de acento.", "1 año", "Preferencia, propia"],
        ["sobre", "Rela", "Solo si contestas a un disco cerrado sin cuenta: un número al azar para enseñarte tu respuesta cuando vuelvas y que cada persona conteste una vez.", "1 año", "Técnica, propia"],
      ])],
      ["Almacenamiento del navegador", table(["Clave", "Dónde", "Para qué", "Duración", "Tipo"], [
        ["rela:intro, rela:intro:full", "localStorage", "No repetirte la intro si ya la viste.", "Hasta que lo borres", "Preferencia"],
        ["rela:sound, rela:freq-sound", "localStorage", "Recordar si quieres el sonido activado.", "Hasta que lo borres", "Preferencia"],
        ["rela:tonos", "localStorage", "Recordar si quieres oír tu curva al cerrar un disco.", "Hasta que lo borres", "Preferencia"],
        ["rela:sobre:…", "localStorage", "Guardar las notas que estás poniendo en un disco cerrado que te han mandado, por si se corta la conexión.", "Hasta que contestas o lo borres", "Técnica"],
        ["rela:ears-tab", "localStorage", "Recordar la pestaña que tenías abierta en Oídos.", "Hasta que lo borres", "Preferencia"],
        ["rela:rating:…", "localStorage", "Guardar las notas de un disco (con su título y portada) cuando lo puntúas sin cuenta, para no perderlas y enseñarte tus discos en la portada. Al entrar te preguntamos si quieres pasarlas a tu perfil.", "Hasta que lo borres o las pases a tu perfil", "Técnica"],
        ["rela:import:done", "sessionStorage", "Recordar que ya te hemos preguntado si quieres pasar esas notas a tu perfil, para no repetirlo.", "Hasta que cierres la pestaña", "Técnica"],
        ["rela:anon", "sessionStorage", "Contar cuánta gente está conectada ahora sin saber quién eres.", "Hasta cerrar la pestaña", "Técnica"],
        ["Service worker y caché", "Navegador", "Que la web cargue rápido y, si los activas, recibir avisos push.", "Hasta que lo borres", "Técnica"],
      ])],
      ["Analítica", "Si está activada, usamos PostHog (servidores en la UE) <b>sin cookies ni almacenamiento</b>: los datos se guardan solo en memoria mientras la pestaña está abierta y no grabamos sesiones. No sirve para identificarte entre visitas."],
      ["Contenido de terceros", "Rela no incrusta vídeos, mapas, botones sociales ni píxeles de seguimiento. Las tipografías están alojadas en nuestro propio servidor. Las portadas se cargan desde la CDN de Deezer (y, si conectas Spotify o Last.fm, también desde sus servidores), que recibe tu dirección IP como cualquier servidor web, pero no pone cookies. Los avances de 30 segundos también vienen de Deezer y solo se cargan cuando pulsas «play»."],
      ["Cómo borrarlas o bloquearlas", "Puedes borrar o bloquear las cookies y el almacenamiento desde la configuración de tu navegador. Si bloqueas las técnicas, no podrás iniciar sesión. Si algún día añadimos cookies que necesiten tu permiso, te lo pediremos antes con un aviso que tendrá «Aceptar» y «Rechazar» igual de visibles."],
    ],
  },
  en: {
    title: "Cookie policy", updated: "Last updated: December 2026",
    intro: "Rela only uses <b>technical or preference</b> cookies and browser storage that are needed for the site to work the way you ask. We don't use advertising, profiling or analytics cookies, so we don't show a consent banner: these are exempt under article 22.2 of Spanish LSSI-CE and the Spanish Data Protection Agency's cookie guidance.",
    sections: [
      ["Cookies", table(["Name", "Set by", "Purpose", "Duration", "Type"], [
        ["sb-…-auth-token", "Rela (via Supabase)", "Keep you signed in.", "Until you sign out (max. 400 days)", "Technical, first-party"],
        ["sp_state", "Rela", "Protect the Spotify connection when you turn it on.", "10 minutes", "Technical, first-party"],
        ["lang", "Rela", "Remember your language.", "1 year", "Preference, first-party"],
        ["theme", "Rela", "Remember light or dark mode.", "1 year", "Preference, first-party"],
        ["accent", "Rela", "Remember your accent colour.", "1 year", "Preference, first-party"],
        ["sobre", "Rela", "Only if you answer a sealed record without an account: a random number to show you your answer when you come back and let each person answer once.", "1 year", "Technical, first-party"],
      ])],
      ["Browser storage", table(["Key", "Where", "Purpose", "Duration", "Type"], [
        ["rela:intro, rela:intro:full", "localStorage", "Don't replay the intro once you've seen it.", "Until you clear it", "Preference"],
        ["rela:sound, rela:freq-sound", "localStorage", "Remember whether you want sound on.", "Until you clear it", "Preference"],
        ["rela:tonos", "localStorage", "Remember whether you want to hear your curve when closing a record.", "Until you delete it", "Preference"],
        ["rela:sobre:…", "localStorage", "Keep the scores you are entering in a sealed record someone sent you, in case the connection drops.", "Until you answer or delete it", "Technical"],
        ["rela:ears-tab", "localStorage", "Remember the tab you had open in Ears.", "Until you clear it", "Preference"],
        ["rela:rating:…", "localStorage", "Keep a record's scores (with its title and cover) when you rate it without an account, so you don't lose them and can see your records on the home page. When you sign in we ask if you want to move them to your profile.", "Until you clear it or move them to your profile", "Technical"],
        ["rela:import:done", "sessionStorage", "Remember we've already asked whether to move those scores to your profile, so we don't ask again.", "Until you close the tab", "Technical"],
        ["rela:anon", "sessionStorage", "Count how many people are online without knowing who you are.", "Until you close the tab", "Technical"],
        ["Service worker and cache", "Browser", "Make the site load fast and, if you turn them on, receive push notifications.", "Until you clear it", "Technical"],
      ])],
      ["Analytics", "When enabled, we use PostHog (EU servers) <b>with no cookies or storage</b>: data lives only in memory while the tab is open and we don't record sessions. It can't recognise you across visits."],
      ["Third-party content", "Rela doesn't embed videos, maps, social buttons or tracking pixels. Fonts are hosted on our own server. Covers load from Deezer's CDN (and from Spotify's or Last.fm's servers if you connect them), which sees your IP address like any web server but sets no cookies. 30-second previews also come from Deezer and only load when you press play."],
      ["How to delete or block them", "You can delete or block cookies and storage in your browser settings. If you block the technical ones you won't be able to sign in. If we ever add cookies that need your permission, we'll ask first with a notice where “Accept” and “Reject” are equally visible."],
    ],
  },
} as const;

export default async function Cookies() {
  const { lang } = await getT();
  const c = lang === "es" ? C.es : C.en;
  return <LegalDoc title={c.title} updated={c.updated} intro={c.intro} sections={c.sections} />;
}
