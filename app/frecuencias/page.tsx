import Link from "next/link";
import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getFrequencies } from "@/lib/frecuencias";
import { FreqFeed } from "@/components/FreqFeed";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.freq.title, description: t.freq.sub }; }

export default async function Frecuencias() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  if (!sb) return <div className="wrap"><p className="empty">{t.freq.empty}</p></div>;
  const { cards, mine } = await getFrequencies(sb, user?.id ?? null).catch(() => ({ cards: [], mine: 0 }));
  return (
    <div className="freq-wrap">
      <FreqFeed cards={cards} loggedIn={!!user} mine={mine} />
      {!cards.length && (
        <div className="wrap">
          <section className="hello zine-head"><span className="kicker">{t.freq.kicker}</span><h1>{t.freq.title}</h1><p>{t.freq.sub}</p></section>
          <p className="empty">{user ? t.freq.empty : <Link className="linkbtn" href="/entrar?next=/frecuencias">{t.freq.login}</Link>}</p>
        </div>
      )}
    </div>
  );
}
