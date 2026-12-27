import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { LegalDoc, RF } from "@/components/LegalDoc";
import { PRICES } from "@/lib/billing";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.footer.terms, description: lang === "es" ? "Rela Music: normas de uso, contenido, moderación y condiciones de los planes de pago." : "Rela Music: rules of use, content, moderation and paid plan conditions." }; }

const EMAIL = RF("email de contacto");
const eur = (n: number) => n.toFixed(2).replace(".", ",") + " €";
const P = PRICES;
const C = {
  es: {
    title: "Términos de uso", updated: "Última actualización: diciembre de 2026",
    s: [
      ["Qué es Rela", "Rela es una web para puntuar discos canción a canción, escribir reseñas, debatirlas y seguir a otras personas y artistas. Está en fase de pruebas y puede cambiar o fallar."],
      ["Tu contenido", "Lo que publicas (reseñas, respuestas, fotos) es tuyo. Al publicarlo nos permites mostrarlo en Rela. Eres responsable de lo que publicas."],
      ["Normas de convivencia", ["Critica la música, no a las personas. Nada de insultos, acoso, odio ni amenazas.", "No publiques contenido ilegal, sexual explícito, spam ni datos personales de otras personas.", "No suplantes a nadie ni a ningún artista."]],
      ["Moderación", "Podemos ocultar contenido que incumpla estas normas o suspender cuentas. Puedes denunciar cualquier reseña desde el botón “Denunciar”."],
      ["Música y portadas", "Los datos de los discos y las portadas vienen del catálogo de Deezer y pertenecen a sus titulares. Los enlaces a Spotify, Deezer, Genius y Google Traductor llevan a servicios externos con sus propias condiciones."],
      ["Edad mínima", "Debes tener al menos 14 años para usar Rela."],
      ["Juegos y XP", "Las apuestas, el quiz y el resto de juegos usan solo XP, puntos sin valor económico que no se compran, no se venden y no se pueden cambiar por dinero ni premios."],
      ["Planes de pago (Pro y Artista)", [
        `Precios, IVA incluido: Pro ${eur(P.pro.month)} al mes o ${eur(P.pro.year)} al año; Artista ${eur(P.artist.month)} al mes o ${eur(P.artist.year)} al año. Antes de pagar verás el precio final en la pantalla de pago.`,
        "El pago lo procesa Stripe. La suscripción se renueva sola al final de cada periodo hasta que la canceles.",
        "Puedes cancelar cuando quieras desde «Gestionar suscripción» en la página Pro: seguirás teniendo el plan hasta el final del periodo ya pagado. Si borras la cuenta, la suscripción se cancela en ese momento.",
        `<b>Derecho de desistimiento:</b> si eres consumidor, tienes 14 días naturales desde la contratación para desistir sin dar explicaciones. Escríbenos a ${EMAIL} (puedes usar este texto: «Desisto del contrato de Rela [plan] contratado el [fecha], a nombre de [email de la cuenta]») y te devolveremos el importe en un máximo de 14 días por el mismo medio de pago. ${RF("decide si devuelves el 100 % o descuentas la parte ya usada; si cobras desde el primer día, el checkout debe pedir el consentimiento expreso para empezar ya")}`,
      ]],
      ["Quién presta el servicio", `Rela lo presta ${RF("titular")}. Todos los datos están en el <a href="/aviso-legal">Aviso legal</a>. Contacto: ${EMAIL}.`],
      ["Cambios y ley aplicable", "Si cambiamos estos términos de forma importante, te avisaremos antes en Rela. Se rigen por la ley española; si eres consumidor, puedes acudir a los tribunales de tu domicilio y a la plataforma europea de resolución de litigios en línea."],
    ],
  },
  en: {
    title: "Terms of use", updated: "Last updated: December 2026",
    s: [
      ["What Rela is", "Rela is a website to rate records track by track, write reviews, debate them and follow other people and artists. It's in beta and may change or break."],
      ["Your content", "What you post (reviews, replies, photos) is yours. By posting it you allow us to show it on Rela. You're responsible for what you post."],
      ["Community rules", ["Criticise the music, not people. No insults, harassment, hate or threats.", "Don't post illegal or sexually explicit content, spam, or other people's personal data.", "Don't impersonate anyone, including artists."]],
      ["Moderation", "We may hide content that breaks these rules or suspend accounts. You can report any review with the “Report” button."],
      ["Music and covers", "Record data and covers come from Deezer's catalogue and belong to their owners. Links to Spotify, Deezer, Genius and Google Translate go to external services with their own terms."],
      ["Minimum age", "You must be at least 14 to use Rela."],
      ["Games and XP", "Bets, the quiz and the other games use XP only: points with no monetary value that can't be bought, sold or exchanged for money or prizes."],
      ["Paid plans (Pro and Artist)", [
        `Prices, VAT included: Pro ${eur(P.pro.month)} a month or ${eur(P.pro.year)} a year; Artist ${eur(P.artist.month)} a month or ${eur(P.artist.year)} a year. You'll see the final price on the payment screen before paying.`,
        "Payments are processed by Stripe. The subscription renews automatically at the end of each period until you cancel.",
        "You can cancel at any time from “Manage subscription” on the Pro page; you keep the plan until the end of the period already paid. If you delete your account, the subscription is cancelled there and then.",
        `<b>Right of withdrawal:</b> if you're a consumer, you have 14 calendar days from purchase to withdraw without giving a reason. Write to ${EMAIL} (for example: “I withdraw from the Rela [plan] contract bought on [date] for [account email]”) and we'll refund you within 14 days using the same payment method. ${RF("decide whether to refund 100% or deduct the part already used")}`,
      ]],
      ["Who provides the service", `Rela is provided by ${RF("owner")}. Full details in the <a href="/aviso-legal">Legal notice</a>. Contact: ${EMAIL}.`],
      ["Changes and governing law", "If we change these terms in an important way, we'll tell you on Rela first. They're governed by Spanish law; consumers may go to the courts where they live."],
    ],
  },
} as const;

export default async function Terminos() {
  const { lang } = await getT();
  const c = lang === "es" ? C.es : C.en;
  return <LegalDoc title={c.title} updated={c.updated} sections={c.s} />;
}
