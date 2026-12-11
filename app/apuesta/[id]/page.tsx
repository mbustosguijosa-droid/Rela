import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getT } from "@/lib/i18n-server";
import { getBet } from "@/lib/bets";
import { BetTicket } from "@/components/BetTicket";
import { ShareBet } from "@/components/ShareBet";
import { EarsNav } from "@/components/EarsNav";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ nueva?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params; const [{ sb }, { t }] = await Promise.all([getViewer(), getT()]);
  const b = sb ? await getBet(sb, id) : null;
  if (!b) return { title: t.bets.title };
  const title = b.status === "won" ? t.bets.shareWonText(b.artist_name, b.multiplier) : t.bets.shareText(b.artist_name, b.multiplier);
  return { title, description: t.bets.sub, openGraph: { title, description: t.bets.sub }, twitter: { card: "summary_large_image" } };
}

/** Página pública de una apuesta: es lo que se comparte ("guarda esto") y lo que demuestra el acierto. */
export default async function ApuestaPage({ params, searchParams }: Props) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const [{ sb, user }, { t, locale }] = await Promise.all([getViewer(), getT()]);
  if (!sb) notFound();
  const b = await getBet(sb, id);
  if (!b) notFound();
  const { data: who } = await sb.from("profiles").select("handle").eq("id", b.user_id).maybeSingle();
  const own = user?.id === b.user_id;
  return (
    <div className="wrap bet-page">
      <EarsNav t={t} on="apuestas" />
      {q.nueva && own && <div className="pro-notice ok" role="status">{t.bets.placed}</div>}
      <section className="bet-hero">
        <BetTicket b={b} t={t} locale={locale} who={who} link={false} fresh={!!q.nueva && own} />
        <div className="bet-actions">
          {own && <ShareBet b={{ id: b.id, artist_name: b.artist_name, picture_url: b.picture_url, fans_start: b.fans_start, fans_now: b.fans_now, target: b.target, multiplier: b.multiplier, deadline: b.deadline, status: b.status }} handle={who?.handle ?? "rela"} />}
          <Link className="btn" href={`/artista/${b.artist_id}`}>{b.artist_name} →</Link>
          {!own && <Link className="btn primary" href="/apuestas">{t.bets.cta}</Link>}
        </div>
      </section>
    </div>
  );
}
