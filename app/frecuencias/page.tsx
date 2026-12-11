import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getFrequencies } from "@/lib/frecuencias";
import { FreqFeed } from "@/components/FreqFeed";
import { EarsNav } from "@/components/EarsNav";
import { GameEmpty } from "@/components/GameEmpty";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.freq.title, description: t.freq.sub }; }

export default async function Frecuencias() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  if (!sb) return (
    <div className="wrap">
      <EarsNav t={t} on="frecuencias" />
      <GameEmpty k="freq" h1 kicker={t.freq.title} title={t.freq.guestTitle} text={t.freq.sub} cta={{ href: "/entrar?next=/frecuencias", label: t.freq.login }} alt={{ href: "/gemelos", label: t.freq.endTwins }} />
    </div>
  );
  const { cards, mine } = await getFrequencies(sb, user?.id ?? null).catch(() => ({ cards: [], mine: 0 }));
  return (
    <div className="freq-wrap">
      <FreqFeed cards={cards} loggedIn={!!user} mine={mine} />
      {!cards.length && (
        <div className="wrap">
          <EarsNav t={t} on="frecuencias" />
          {user ? <GameEmpty k="freq" h1 kicker={t.freq.title} title={t.freq.emptyTitle} text={t.freq.empty} cta={{ href: "/buscar", label: t.freq.endRate }} alt={{ href: "/gemelos", label: t.freq.endTwins }} />
            : <GameEmpty k="freq" h1 kicker={t.freq.title} title={t.freq.guestTitle} text={t.freq.loginSub} cta={{ href: "/entrar?next=/frecuencias", label: t.freq.login }} alt={{ href: "/gemelos", label: t.freq.endTwins }} />}
        </div>
      )}
    </div>
  );
}
