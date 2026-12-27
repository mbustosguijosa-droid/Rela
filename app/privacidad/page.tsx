import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { LegalDoc, RF } from "@/components/LegalDoc";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getT();
  return { title: t.footer.privacy, description: lang === "es" ? "Qué datos guarda Rela, para qué, durante cuánto tiempo y cómo ejercer tus derechos (RGPD y LOPDGDD)." : "What data Rela stores, why, for how long and how to exercise your rights (GDPR)." };
}

const EMAIL = RF("email de contacto para privacidad");
const C = {
  es: {
    title: "Política de privacidad", updated: "Última actualización: diciembre de 2026",
    sections: [
      ["Quién es el responsable", `${RF("nombre y apellidos o razón social")}, con NIF ${RF("NIF")} y domicilio en ${RF("dirección postal")}. Puedes escribirnos sobre privacidad a ${EMAIL}. Más datos en el <a href="/aviso-legal">Aviso legal</a>.`],
      ["Qué datos guardamos", [
        "<b>Cuenta:</b> tu email y, si entras con Google, tu nombre y foto de Google.",
        "<b>Perfil:</b> lo que tú escribas o subas (nombre, usuario, bio, ciudad, foto, cabecera, color).",
        "<b>Actividad:</b> tus notas, reseñas, reacciones, respuestas, mensajes, clubes, a quién sigues, qué artistas sigues, tu XP y tus apuestas de XP.",
        "<b>Si conectas Spotify o Last.fm:</b> tu nombre en ese servicio y lo que has escuchado, tus temas y artistas top.",
        "<b>Si eres Pro o Artista:</b> el plan, su estado y el identificador de cliente de Stripe. Los datos de la tarjeta los gestiona Stripe; nosotros nunca los vemos.",
        "<b>Avisos:</b> si activas los avisos push, la suscripción de tu navegador.",
        "<b>Discos cerrados:</b> si mandas uno, una copia de tus notas y de los títulos. Si contestas al de otra persona, tus notas, lo que creías que os separaría y la frase que escribas; las ve quien te lo mandó. Sin cuenta no te pedimos ningún dato: solo un mote, si quieres. Los borra quien lo mandó o quien contestó, desde el propio enlace.",
        "<b>Límite de uso:</b> cuando buscas, juegas o contestas a un disco cerrado, una huella cifrada de tu cuenta o, si no has entrado, de tu IP, para frenar los abusos. No guardamos la IP: la huella caduca al minuto y se borra en un día como máximo.",
      ]],
      ["Para qué y con qué base legal", [
        "<b>Darte el servicio</b> (cuenta, perfil, notas, reseñas, amigos, juegos, recomendaciones): ejecución del contrato que aceptas con los <a href=\"/terminos\">Términos</a> (art. 6.1.b RGPD).",
        "<b>Cobrar los planes de pago</b> y cumplir con Hacienda: ejecución del contrato y obligación legal (art. 6.1.b y 6.1.c).",
        "<b>Moderar el contenido público</b> (revisión automática de reseñas y respuestas, denuncias) y evitar abusos: interés legítimo en que Rela sea un sitio seguro (art. 6.1.f).",
        "<b>Analítica de uso anónima</b>, sin cookies, para saber qué funciona: interés legítimo (art. 6.1.f).",
        "<b>Resumen semanal por correo y avisos push</b>: tu consentimiento, que puedes retirar cuando quieras desde tu perfil (art. 6.1.a).",
        "<b>Conectar Spotify o Last.fm</b>: tu consentimiento al conectarlo; puedes desconectarlo cuando quieras.",
        "No vendemos tus datos, no los usamos para publicidad y no tomamos decisiones automatizadas con efectos legales sobre ti.",
      ]],
      ["Qué es público", "Tu perfil, tus notas, reseñas, respuestas y a quién sigues son visibles para cualquiera que visite Rela y pueden aparecer en buscadores. Tu email y tus mensajes privados no son públicos."],
      ["Cuánto tiempo los guardamos", "Mientras tengas la cuenta. Si la borras tú desde <a href=\"/perfil/cuenta\">Tu cuenta y tus datos</a>, eliminamos tus datos en ese momento; si nos lo pides por correo, en un máximo de 30 días. Se conservan solo los que la ley nos obliga a conservar (por ejemplo, los datos de facturación, durante 6 años por el Código de Comercio). Los clubes que creaste y donde hay más gente pasan a su miembro más antiguo. Al cambiar la foto o la cabecera, la anterior se borra. Las copias de seguridad se sobrescriben en un máximo de 30 días más."],
      ["Con quién los compartimos", [
        "<b>Supabase</b> (base de datos, autenticación y archivos) " + RF("región del proyecto de Supabase, p. ej. UE (Fráncfort)") + ".",
        "<b>Vercel</b> (alojamiento de la web), con sede en EE. UU.",
        "<b>Stripe</b> (pagos), solo si contratas un plan.",
        "<b>Resend</b> (envío del correo semanal), con sede en EE. UU.",
        "<b>PostHog</b> (analítica anónima), servidores en la UE.",
        "<b>Anthropic</b> (revisión automática de reseñas y respuestas públicas con Claude), con sede en EE. UU.",
        "<b>Google</b>, solo si eliges entrar con Google; <b>Spotify</b> o <b>Last.fm</b>, solo si los conectas.",
        "Todos actúan como encargados del tratamiento o servicios que tú eliges conectar. Cuando los datos salen del Espacio Económico Europeo, la transferencia se ampara en el Marco de Privacidad de Datos UE-EE. UU. o en las cláusulas contractuales tipo de la Comisión Europea.",
        "El catálogo de música viene de la API pública de Deezer: no compartimos tus datos con Deezer.",
      ]],
      ["Tus derechos", `Puedes pedir el acceso, la rectificación, la supresión, la oposición, la limitación del tratamiento y la portabilidad de tus datos, y retirar tu consentimiento cuando quieras, escribiendo a ${EMAIL}. Descargar tus datos y borrar la cuenta lo puedes hacer tú, sin escribirnos, en <a href="/perfil/cuenta">Tu cuenta y tus datos</a> (<a href="/borrar-cuenta">cómo se hace</a>). Te contestamos en un mes como máximo. Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener">aepd.es</a>).`],
      ["Edad mínima", "Para usar Rela debes tener al menos 14 años (art. 7 LOPDGDD)."],
      ["Cookies", "Solo usamos cookies y almacenamiento técnicos o de preferencias. Tienes la lista completa en la <a href=\"/cookies\">Política de cookies</a>."],
      ["Cambios", "Si cambiamos esta política de forma importante, te avisaremos en Rela antes de que entre en vigor."],
    ],
  },
  en: {
    title: "Privacy policy", updated: "Last updated: December 2026",
    sections: [
      ["Who is responsible", `${RF("full name or company name")}, tax ID ${RF("NIF")}, address ${RF("postal address")}. Write to us about privacy at ${EMAIL}. More details in the <a href="/aviso-legal">Legal notice</a>.`],
      ["What data we store", [
        "<b>Account:</b> your email and, if you sign in with Google, your Google name and photo.",
        "<b>Profile:</b> whatever you write or upload (name, username, bio, city, photo, header, colour).",
        "<b>Activity:</b> your scores, reviews, reactions, replies, messages, clubs, who and which artists you follow, your XP and your XP bets.",
        "<b>If you connect Spotify or Last.fm:</b> your name on that service and your listening history, top tracks and artists.",
        "<b>If you're Pro or Artist:</b> your plan, its status and your Stripe customer ID. Card details are handled by Stripe; we never see them.",
        "<b>Notifications:</b> if you turn on push notifications, your browser's subscription.",
        "<b>Sealed records:</b> if you send one, a copy of your scores and the song titles. If you answer someone else's, your scores, your guess and the line you write; the sender sees them. Without an account we ask for no personal data, only a nickname if you like. Either the sender or the person who answered can delete them from the link itself.",
        "<b>Usage limits:</b> when you search, play or answer a sealed record, a keyed hash of your account or, if you aren't signed in, of your IP address, to stop abuse. We don't store the IP address: the hash expires after a minute and is deleted within a day.",
      ]],
      ["Why, and on what legal basis", [
        "<b>Providing the service</b> (account, profile, scores, reviews, friends, games, recommendations): performance of the contract you accept with the <a href=\"/terminos\">Terms</a> (art. 6.1.b GDPR).",
        "<b>Charging for paid plans</b> and meeting tax obligations: contract and legal obligation (art. 6.1.b and 6.1.c).",
        "<b>Moderating public content</b> (automatic review of reviews and replies, reports) and preventing abuse: legitimate interest in keeping Rela safe (art. 6.1.f).",
        "<b>Anonymous, cookie-free usage analytics</b>: legitimate interest (art. 6.1.f).",
        "<b>Weekly email and push notifications</b>: your consent, which you can withdraw from your profile at any time (art. 6.1.a).",
        "<b>Connecting Spotify or Last.fm</b>: your consent when you connect; you can disconnect at any time.",
        "We don't sell your data, use it for advertising or make automated decisions with legal effects on you.",
      ]],
      ["What is public", "Your profile, scores, reviews, replies and who you follow are visible to anyone visiting Rela and may appear in search engines. Your email and private messages are not public."],
      ["How long we keep it", "While you have an account. If you delete it yourself from <a href=\"/perfil/cuenta\">Your account and your data</a>, we erase your data there and then; if you ask us by email, within 30 days. We only keep what the law requires (for example billing records, for 6 years). Clubs you created that have other people in them go to their longest-standing member. When you change your photo or header, the previous one is deleted. Backups are overwritten within a further 30 days."],
      ["Who we share it with", [
        "<b>Supabase</b> (database, authentication and files) " + RF("Supabase project region, e.g. EU (Frankfurt)") + ".",
        "<b>Vercel</b> (website hosting), based in the US.",
        "<b>Stripe</b> (payments), only if you buy a plan.",
        "<b>Resend</b> (weekly email), based in the US.",
        "<b>PostHog</b> (anonymous analytics), EU servers.",
        "<b>Anthropic</b> (automatic review of public reviews and replies with Claude), based in the US.",
        "<b>Google</b>, only if you choose to sign in with Google; <b>Spotify</b> or <b>Last.fm</b>, only if you connect them.",
        "All of them act as processors or are services you choose to connect. Transfers outside the European Economic Area rely on the EU-US Data Privacy Framework or the European Commission's standard contractual clauses.",
        "The music catalogue comes from Deezer's public API: we don't share your data with Deezer.",
      ]],
      ["Your rights", `You can ask for access, rectification, erasure, objection, restriction and portability of your data, and withdraw consent at any time, by writing to ${EMAIL}. You can download your data and delete your account yourself, without writing to us, in <a href="/perfil/cuenta">Your account and your data</a> (<a href="/borrar-cuenta">how it works</a>). We reply within one month. If you think we haven't handled your data properly, you can complain to the Spanish Data Protection Agency (<a href="https://www.aepd.es" rel="noopener">aepd.es</a>) or your local authority.`],
      ["Minimum age", "You must be at least 14 to use Rela."],
      ["Cookies", "We only use technical and preference cookies and storage. The full list is in the <a href=\"/cookies\">Cookie policy</a>."],
      ["Changes", "If we change this policy in an important way, we'll let you know on Rela before it takes effect."],
    ],
  },
} as const;

export default async function Privacidad() {
  const { lang } = await getT();
  const c = lang === "es" ? C.es : C.en;
  return <LegalDoc title={c.title} updated={c.updated} sections={c.sections} />;
}
