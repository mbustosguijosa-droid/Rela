import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import type { Challenge, WeekRecord } from "@/lib/community";
import { cls, f1 as fmt1 } from "@/lib/format";

/**
 * Disco de la semana de la comunidad + tu reto semanal: dos motivos para volver cada semana.
 * La caja del disco es una tarjeta destacada (portada grande con el vinilo asomando y la nota como sello);
 * sin notas, la funda vacía con un «?» invita a puntuar. Idea de las «Feature Card» de 21st.dev, en papel y tinta.
 */
export function Weekly({ week, challenge, t }: { week: WeekRecord | null; challenge: Challenge | null; t: Dict }) {
  return (
    <section className="section weekly">
      <article className={`week-card wk-feature ${week ? "has-rec" : "is-empty"}`}>
        <div className="wk-art" aria-hidden="true">
          <span className="wk-vinyl" />
          {week ? (
            <Link href={`/album/${week.rel.id}`} className="wk-sleeve" tabIndex={-1}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={week.rel.cover_url ?? ""} alt="" />
            </Link>
          ) : <span className="wk-sleeve wk-blank"><b>?</b></span>}
          {week && <span className={`wk-stamp s-${cls(week.avg)}`}>{fmt1(week.avg, t.dec === "." ? "en" : undefined)}</span>}
        </div>
        <div className="wk-body">
          <div className="wk-label"><span className="wk-kicker">{week && <em>{t.grow.weekTop}</em>}{t.grow.week}</span></div>
          {week ? (
            <>
              <Link href={`/album/${week.rel.id}`} className="wk-title">{week.rel.title}</Link>
              <span className="wk-artist">{week.rel.artist_name}</span>
              <small className="wk-stats">{t.grow.weekStats(week.n, fmt1(week.avg, t.dec === "." ? "en" : undefined))}</small>
              <Link className="btn primary sm wk-cta" href={`/album/${week.rel.id}`}>{t.grow.weekOpen}</Link>
            </>
          ) : (
            <>
              <b className="wk-title">{t.grow.weekEmptyTitle}</b>
              <p className="wk-empty">{t.grow.weekEmpty}</p>
              <Link className="btn primary sm wk-cta" href="/buscar">{t.grow.weekCta}</Link>
            </>
          )}
          <small className="wk-sub">{t.grow.weekSub}</small>
        </div>
      </article>
      {challenge && (
        <div className={`week-card chal ${challenge.done >= challenge.goal ? "done" : ""}`}>
          <div className="wk-label">{t.grow.challenge}<span className="muted">{t.grow.ends(challenge.daysLeft)}</span></div>
          <b className="chal-t">{t.grow.challenges[challenge.k]}</b>
          <div className="chal-meter" role="progressbar" aria-valuemin={0} aria-valuemax={challenge.goal} aria-valuenow={challenge.done} aria-label={t.grow.challenge}>
            {Array.from({ length: challenge.goal }, (_, i) => <i key={i} className={i < challenge.done ? "on" : ""} />)}
          </div>
          <div className="chal-foot">
            <span>{challenge.done >= challenge.goal ? t.grow.challengeDone : t.grow.progress(challenge.done, challenge.goal)}</span>
            {challenge.done < challenge.goal && <Link className="btn sm" href={challenge.level ? `/buscar?nivel=${challenge.level}` : "/buscar"}>{t.grow.challengeCta}</Link>}
          </div>
        </div>
      )}
    </section>
  );
}
