import Link from "next/link";
import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getTwins, type Twin } from "@/lib/twins";
import { getFollowing } from "@/lib/reviews";
import { Avatar } from "@/components/Avatar";
import { HowSteps } from "@/components/HowSteps";
import { FollowButton } from "@/components/FollowButton";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.twins.title }; }

export default async function Gemelos() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  if (!sb || !user) return <div className="wrap"><section className="hello zine-head"><h1>{t.twins.title}</h1><p>{t.twins.sub}</p></section><HowSteps t={t} steps={t.how.twins} /><p className="empty"><Link className="linkbtn" href="/entrar?next=/gemelos">{t.twins.login}</Link></p></div>;
  const [{ twins, opposite, mine }, following] = await Promise.all([getTwins(sb, user.id), getFollowing(sb, user.id)]);
  const ids = [...twins.map((x) => x.user_id), ...(opposite ? [opposite.user_id] : [])];
  const { data: people } = ids.length ? await sb.from("profiles").select("id, handle, name, avatar_url, accent, city").in("id", ids) : { data: [] };
  const P = new Map((people ?? []).map((p) => [p.id, p]));
  const card = (x: Twin, opp = false) => {
    const p = P.get(x.user_id); if (!p) return null;
    return (
      <article key={x.user_id} className={`twin ${opp ? "opp" : ""}`}>
        <div className="twin-ring" style={{ ["--m" as string]: `${x.match}%` }}><Avatar p={p} size={64} /><b>{x.match}%</b></div>
        <Link href={`/u/${p.handle}`} className="twin-name"><b>{p.name || p.handle}</b><small>@{p.handle}{p.city ? ` · ${p.city}` : ""}</small></Link>
        <small className="muted">{t.twins.common(x.common)}</small>
        {x.agree.length > 0 && <div className="twin-covers" title={t.twins.agree}>{x.agree.map((r) => (
          // eslint-disable-next-line @next/next/no-img-element
          <Link key={r.id} href={`/album/${r.id}`}><img src={r.cover_url ?? ""} alt={r.title} loading="lazy" /></Link>
        ))}</div>}
        <div className="twin-actions"><FollowButton userId={p.id} initial={following.includes(p.id)} loggedIn /><Link className="btn sm" href={`/mensajes/${p.handle}`}>{t.twins.message}</Link></div>
      </article>
    );
  };
  return (
    <div className="wrap">
      <section className="hello zine-head"><span className="kicker">{t.friends.title}</span><h1>{t.twins.title}</h1><p>{t.twins.sub}</p>{twins.length > 0 && <Link className="btn primary" href="/frecuencias">{t.freq.open} →</Link>}</section>
      <HowSteps t={t} steps={t.how.twins} />
      {mine < 2 ? <p className="empty">{t.twins.need}</p> : !twins.length ? <p className="empty">{t.twins.none}</p> : (
        <section className="section"><div className="twins">{twins.map((x) => card(x))}</div></section>
      )}
      {opposite && (
        <section className="section">
          <div className="sec-head"><div><h2>{t.twins.opposite}</h2><span>{t.twins.oppositeSub}</span></div></div>
          <div className="twins">{card(opposite, true)}</div>
        </section>
      )}
    </div>
  );
}
