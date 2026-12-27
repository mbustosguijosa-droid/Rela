import Link from "next/link";
import type { Metadata } from "next";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { timeAgoT } from "@/lib/i18n";
import { TABLA_OCULTABLE, type Denunciable } from "@/lib/denuncias";
import { isAdmin } from "@/lib/community";
import { ModButtons } from "@/components/ModButtons";

export const metadata: Metadata = { title: "Moderación", robots: { index: false } };

type Rep = { id: string; reporter_id: string; target_type: Denunciable; target_id: string; reason: string; status: string; note?: string | null; created_at: string };

export default async function Moderacion() {
  const [{ sb, user }, { t }] = await Promise.all([getViewer(), getT()]);
  if (!sb || !user || !(await isAdmin(sb, user.id))) return <div className="wrap"><section className="hello"><h1>{t.grow.mod}</h1><p>{t.grow.modNo}</p></section></div>;

  const { data } = await sb.from("reports").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(300);
  const reps = (data ?? []) as Rep[];
  // Agrupar por contenido denunciado
  const groups = new Map<string, Rep[]>();
  reps.forEach((r) => { const k = `${r.target_type}:${r.target_id}`; groups.set(k, [...(groups.get(k) ?? []), r]); });
  const ids = (type: string) => [...groups.values()].filter((g) => g[0].target_type === type).map((g) => g[0].target_id);
  const [{ data: rvs }, { data: rps }, { data: cms }, { data: frs }, { data: prs }] = await Promise.all([
    ids("review").length ? sb.from("reviews").select("id, body, hidden, user_id, release_id").in("id", ids("review")) : Promise.resolve({ data: [] }),
    ids("reply").length ? sb.from("replies").select("id, body, hidden, user_id, review_id").in("id", ids("reply")) : Promise.resolve({ data: [] }),
    ids("club_message").length ? sb.from("club_messages").select("id, body, hidden, user_id, club_id, channel").in("id", ids("club_message")) : Promise.resolve({ data: [] }),
    ids("sobre").length ? sb.from("sobre_textos").select("id, body, hidden, user_id").in("id", ids("sobre")) : Promise.resolve({ data: [] }),
    sb.from("profiles").select("id, handle, name, bio").in("id", [...new Set([...ids("profile"), ...ids("conversation")])]),
  ]);
  const authorIds = [...(rvs ?? []), ...(rps ?? []), ...(cms ?? []), ...(frs ?? [])].map((x) => x.user_id).filter(Boolean);
  const [{ data: authors }, { data: clubs }] = await Promise.all([
    authorIds.length ? sb.from("profiles").select("id, handle").in("id", authorIds) : Promise.resolve({ data: [] }),
    cms?.length ? sb.from("clubs").select("id, slug, name").in("id", [...new Set(cms.map((x) => x.club_id))]) : Promise.resolve({ data: [] }),
  ]);
  const handleOf = (id: string) => (authors ?? []).find((a) => a.id === id)?.handle;

  return (
    <div className="wrap">
      <section className="hello"><h1>{t.grow.mod}</h1><p>{t.grow.modSub}</p></section>
      <section className="section">
        {!groups.size ? <p className="empty">{t.grow.modEmpty}</p> : (
          <ul className="mod-list">
            {[...groups.values()].sort((a, b) => b.length - a.length).map((g) => {
              const r = g[0];
              const item = r.target_type === "review" ? rvs?.find((x) => x.id === r.target_id) : r.target_type === "reply" ? rps?.find((x) => x.id === r.target_id) : r.target_type === "club_message" ? cms?.find((x) => x.id === r.target_id) : r.target_type === "sobre" ? frs?.find((x) => x.id === r.target_id) : prs?.find((x) => x.id === r.target_id);
              const club = item && "club_id" in item ? clubs?.find((c) => c.id === item.club_id) : null;
              const reasons = [...new Set(g.map((x) => t.grow.reasons[x.reason] ?? x.reason).filter(Boolean))];
              return (
                <li key={r.target_type + r.target_id} className="mod-item">
                  <div className="mod-head">
                    <span className="pill">{r.target_type}</span>
                    <b>{t.grow.reportsN(g.length)}</b>
                    {item && "hidden" in item && item.hidden && <span className="pill hot">{t.grow.isHidden}</span>}
                    <span className="muted">{timeAgoT(t, r.created_at)}</span>
                  </div>
                  {reasons.length > 0 && <small className="muted">{reasons.join(" · ")}</small>}
                  {g.filter((x) => x.note).map((x) => <small key={x.id} className="mod-ai">✦ {x.note}</small>)}
                  {!item ? <p className="muted">{t.grow.gone}</p>
                    : "body" in item ? <>
                        <p className="mod-body">{item.body}</p>
                        <small>{handleOf(item.user_id) && <Link href={`/u/${handleOf(item.user_id)}`}>@{handleOf(item.user_id)}</Link>}{"release_id" in item && <> · <Link href={`/album/${item.release_id}`}>disco</Link></>}{club && item && "channel" in item && <> · <Link href={`/club/${club.slug}?c=${item.channel}`}>{club.name}</Link></>}</small>
                      </>
                    : <p><Link href={`/u/${item.handle}`}><b>@{item.handle}</b></Link> {item.name} <span className="muted">{item.bio}</span></p>}
                  <ModButtons type={r.target_type} id={r.target_id} canHide={!!TABLA_OCULTABLE[r.target_type]} hidden={!!(item && "hidden" in item && item.hidden)} />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
