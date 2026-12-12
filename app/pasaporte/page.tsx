import { GameArt } from "@/components/GameCards";
import { EarsNav } from "@/components/EarsNav";
import { HowSteps } from "@/components/HowSteps";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getConcerts, smallRoom } from "@/lib/passport";
import { PassportForm } from "@/components/PassportForm";
import { Stamps } from "@/components/Stamps";
import { GameEmpty } from "@/components/GameEmpty";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.passport.title, description: metaDesc(lang, "pasaporte") }; }

export default async function Pasaporte() {
  const [{ sb, user }, { t, locale }] = await Promise.all([getViewer(), getT()]);
  if (!sb || !user) return (
    <div className="wrap passport">
      <EarsNav t={t} on="pasaporte" />
      <GameEmpty k="passport" h1 kicker={t.passport.title} title={t.passport.guestTitle} text={t.passport.guestText} cta={{ href: "/entrar?next=/pasaporte", label: t.nav.enter }} alt={{ href: "/jugar", label: t.play.otherGames }} />
      <HowSteps t={t} steps={t.how.passport} />
    </div>
  );
  const list = await getConcerts(sb, user.id);
  const cities = new Set((list ?? []).map((c) => c.city.trim().toLowerCase()).filter(Boolean)).size;
  return (
    <div className="wrap passport">
      <EarsNav t={t} on="pasaporte" />
      <section className="game-hero g-passport">
        <div className="gh-txt"><span className="kicker">{t.passport.stamps(list?.length ?? 0)}{cities ? ` · ${t.passport.cities(cities)}` : ""}{list?.some(smallRoom) ? ` · ${t.passport.smallN(list.filter(smallRoom).length)}` : ""}</span><h1>{t.passport.title}</h1><p>{t.passport.sub}</p></div>
        <GameArt k="passport" />
      </section>
      <HowSteps t={t} steps={t.how.passport} />
      {list === null ? <GameEmpty k="passport" tone="setup" title={t.play.setupTitle} text={t.play.setupText} cta={{ href: "/jugar", label: t.play.otherGames }} note={t.bets.setup.replace("009_apuestas_de_oido", "010_pasaporte_quiz_clubs")} /> : (
        <>
          <details className="invite" open={!list.length}><summary><i aria-hidden="true" /><b>{t.passport.add}</b><em>+</em></summary><PassportForm /></details>
          <section className="section">{list.length ? <Stamps list={list} t={t} locale={locale} own /> : <p className="empty">{t.passport.empty}</p>}</section>
        </>
      )}
    </div>
  );
}
