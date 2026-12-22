import { logTech } from "@/lib/log";
import Link from "next/link";
import { HowSteps } from "@/components/HowSteps";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { releasesByIds } from "@/lib/releases";
import { CreateClub } from "@/components/CreateClub";
import { EmptyState } from "@/components/EmptyState";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.clubs.title, description: metaDesc(lang, "clubes") }; }

type Club = { id: string; slug: string; name: string; description: string; album_id: number | null; created_at: string };

export default async function Clubes() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  const { data, error } = sb ? await sb.from("clubs").select("id, slug, name, description, album_id, created_at").order("created_at", { ascending: false }).limit(60) : { data: null, error: true as const };
  if (error) logTech("clubes", error === true ? "faltan las variables de Supabase en Vercel." : error);
  const clubs = (data ?? []) as Club[];
  const { data: mem } = sb && clubs.length ? await sb.from("club_members").select("club_id, user_id").in("club_id", clubs.map((c) => c.id)) : { data: [] };
  const count = new Map<string, number>(); (mem ?? []).forEach((m) => count.set(m.club_id, (count.get(m.club_id) ?? 0) + 1));
  const mine = new Set((mem ?? []).filter((m) => m.user_id === user?.id).map((m) => m.club_id));
  const covers = sb ? await releasesByIds(sb, clubs.map((c) => c.album_id).filter((x): x is number => !!x)) : new Map();
  const card = (c: Club) => { const a = c.album_id ? covers.get(c.album_id) : null; return (
    <Link key={c.id} href={`/club/${c.slug}`} className="club-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {a?.cover_url ? <img src={a.cover_url} alt="" /> : <span className="club-ph" aria-hidden="true">#</span>}
      <span><b>{c.name}</b><small>{t.clubs.members(count.get(c.id) ?? 0)}{a ? ` · ${a.title}` : ""}</small>{c.description && <em>{c.description}</em>}</span>
    </Link>
  ); };
  return (
    <div className="wrap">
      <section className="hello zine-head"><span className="kicker">{t.clubs.nav}</span><h1>{t.clubs.title}</h1><p>{t.clubs.sub}</p></section>
      <HowSteps t={t} steps={t.how.clubs} />
      {error ? <section className="section"><EmptyState icon="club" title={t.errors.later} cta={{ href: "/buscar", label: t.empty.exploreCta }} /></section> : (
        <>
          {user && <details className="invite"><summary><i aria-hidden="true" /><b>{t.clubs.create}</b><em>+</em></summary><CreateClub /></details>}
          {mine.size > 0 && <section className="section"><div className="sec-head"><h2>{t.clubs.mine}</h2></div><div className="club-grid">{clubs.filter((c) => mine.has(c.id)).map(card)}</div></section>}
          <section className="section"><div className="sec-head"><h2>{t.clubs.all}</h2></div>
            {clubs.length ? <div className="club-grid">{clubs.filter((c) => !mine.has(c.id)).map(card)}</div> : <EmptyState icon="club" title={t.empty.clubsTitle} text={t.empty.clubsText} cta={user ? null : { href: "/entrar?next=/clubes", label: t.nav.enter }} />}</section>
        </>
      )}
    </div>
  );
}
