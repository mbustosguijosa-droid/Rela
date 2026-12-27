import Link from "next/link";
import type { Metadata } from "next";
import { metaDesc } from "@/lib/meta";
import { GENRES, getChartAlbums, getChartArtists, getLatestFrom, searchAlbums, searchArtists } from "@/lib/deezer";
import { SEED_ARTISTS } from "@/lib/seed";
import { fmtDate } from "@/components/Poster";
import { Poster } from "@/components/Poster";
import { CultRow } from "@/components/CultRow";
import { uno } from "@/lib/rutas";
import { exactosPrimero, mismoNombre } from "@/lib/busqueda";
import { getT } from "@/lib/i18n-server";
import { dentroDelLimite } from "@/lib/limite";
import { EmptyState } from "@/components/EmptyState";
import { Row } from "@/components/Row";

export async function generateMetadata(): Promise<Metadata> { const { t, lang } = await getT(); return { title: t.search.title, description: metaDesc(lang, "buscar") }; }

type Props = { searchParams: Promise<{ q?: string; tipo?: string; genero?: string; nivel?: string }> };

export default async function Buscar({ searchParams }: Props) {
  const p = await searchParams;
  const q = uno(p.q) ?? "", tipo = uno(p.tipo) ?? "todo", genero = uno(p.genero) ?? "0", nivel = uno(p.nivel) ?? "todo";
  const query = q.trim().slice(0, 100);
  const { t, locale } = await getT();
  const genre = GENRES.find((g) => String(g.id) === genero) ?? GENRES[0];
  const deMas = !!query && !(await dentroDelLimite("buscar"));
  const [albums, artists] = query && !deMas ? await Promise.all([searchAlbums(query, 40, true), searchArtists(query, 6)]) : [[], []];
  const chip = (k: string, l: string) => (
    <Link className="btn" style={tipo === k ? { background: "var(--fg)", color: "var(--bg)" } : undefined} href={`/buscar?q=${encodeURIComponent(query)}&tipo=${k}`}>{l}</Link>
  );
  // Buscar a un artista por su nombre lo pone primero. Pero casi cualquier título de disco es también el nombre de algún
  // artista diminuto: si hay un disco que se llama justo así, el artista solo gana si es conocido.
  const suArtista = artists.find((ar) => mismoNombre(ar.name, query));
  const buscaArtista = !!suArtista && ((suArtista.nb_fan ?? 0) >= 50_000 || !albums.some((a) => mismoNombre(a.title, query)));
  const filtered = (buscaArtista ? albums : exactosPrimero(albums, query)).filter((a) => tipo === "todo" || (tipo === "album" ? a.record_type === "album" : a.record_type !== "album"));
  const artistas = artists.length > 0 && (
    <section className="section">
      <div className="sec-head"><h2>{t.search.artists}</h2></div>
      <div className="artist-row artist-scroll">
        {artists.map((ar) => (
          <Link key={ar.id} className="artist-card" href={`/artista/${ar.id}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ar.picture_medium} alt="" loading="lazy" />
            <b>{ar.name}</b>
          </Link>
        ))}
      </div>
    </section>
  );
  const poster = (a: (typeof filtered)[number]) => <Poster key={a.id} a={a} meta={<div className="m">{t.kind[a.record_type] ?? t.kind.single}</div>} />;
  const discos = (
    <section className="section">
      <div className="sec-head"><h2>{t.search.records}</h2><span>{filtered.length}</span></div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {chip("todo", t.search.all)}{chip("album", t.search.albums)}{chip("single", t.search.singles)}
      </div>
      {filtered.length ? <div className="grid">{(buscaArtista ? filtered : filtered.slice(0, 6)).map(poster)}</div>
        : <EmptyState icon="search" title={t.empty.searchTitle(query)} text={t.empty.searchText} cta={{ href: "/buscar", label: t.empty.searchCta }} />}
    </section>
  );
  return (
    <div className="wrap">
      <section className="hello">
        <h1>{query ? <>{t.search.resultsFor} <em>{query}</em></> : t.search.explore}</h1>
        {!query && <p>{t.search.exploreIntro}</p>}
        <form className="hero-search" action="/buscar" role="search" style={{ marginTop: 18 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" strokeLinecap="round" /></svg>
          <input name="q" type="search" defaultValue={query} placeholder={t.search.ph} aria-label={t.nav.searchLabel} autoComplete="off" />
          <button className="btn primary" type="submit">{t.nav.search}</button>
        </form>
      </section>
      {!query && <Catalog genre={genre} level={nivel === "culto" || nivel === "under" ? nivel : "todo"} t={t} locale={locale} />}
      {deMas && <section className="section"><p className="notice warn" role="alert">{t.errors.tooMany}</p></section>}
      {/* Los artistas, tras los seis primeros discos: ni tapan el que buscas ni quedan al fondo */}
      {query && !deMas && (buscaArtista ? <>{artistas}{discos}</> : <>{discos}{artistas}{filtered.length > 6 && <section className="section"><div className="grid">{filtered.slice(6).map(poster)}</div></section>}</>)}
    </div>
  );
}

/** Catálogo para explorar sin buscar: géneros, lo más escuchado, artistas del momento y lo recién salido. */
async function Catalog({ genre, level, t, locale }: { genre: (typeof GENRES)[number]; level: "todo" | "culto" | "under"; t: Awaited<ReturnType<typeof getT>>["t"]; locale: string }) {
  const [albums, artists, fresh] = await Promise.all([
    level === "todo" ? getChartAlbums(30, genre.id) : Promise.resolve([]),
    getChartArtists(12, genre.id),
    genre.id === 0 && level === "todo" ? getLatestFrom(SEED_ARTISTS.slice(0, 24), 1) : Promise.resolve([]),
  ]);
  // Semillas para lo pequeño: la escena de Rela en "Todo"; en un género, sus artistas destacados
  const seeds = genre.id === 0 ? SEED_ARTISTS : artists.map((a) => a.id);
  const href = (g: number, lv: string) => { const p = new URLSearchParams(); if (g) p.set("genero", String(g)); if (lv !== "todo") p.set("nivel", lv); const q = p.toString(); return q ? `/buscar?${q}` : "/buscar"; };
  const gName = t.search.genres[genre.k];
  return (
    <>
      <nav className="genre-chips" aria-label={t.search.explore}>
        {GENRES.map((g) => <Link key={g.id} href={href(g.id, level)} className={`q ${g.id === genre.id ? "on" : ""}`} aria-current={g.id === genre.id ? "page" : undefined}>{t.search.genres[g.k]}</Link>)}
      </nav>
      <nav className="level-chips" aria-label={t.grow.level}>
        <span className="muted">{t.grow.level}</span>
        {([["todo", t.grow.lvAll], ["culto", t.grow.lvCulto], ["under", t.grow.lvUnder]] as const).map(([k, l]) => (
          <Link key={k} href={href(genre.id, k)} className={`lv ${k} ${level === k ? "on" : ""}`} aria-current={level === k ? "page" : undefined}>{l}</Link>
        ))}
      </nav>
      {level !== "todo" ? (
        <CultRow grid seeds={seeds} t={t} locale={locale} limit={24} maxFans={level === "under" ? 10_000 : 100_000} minFans={level === "culto" ? 10_000 : undefined}
          title={level === "under" ? `${t.grow.underToday} · ${gName}` : t.grow.cultGenre(gName)} sub={level === "under" ? t.grow.underTodaySub : t.grow.cultTodaySub} />
      ) : (
        <>
          {fresh.length > 0 && (
            <section className="section">
              <div className="sec-head"><h2>{t.search.fresh}</h2></div>
              <Row>{fresh.slice(0, 16).map((a) => <Poster key={a.id} a={a} meta={<div className="m">{fmtDate(a.release_date!, locale)}</div>} />)}</Row>
            </section>
          )}
          <CultRow seeds={seeds} t={t} locale={locale} title={t.grow.cultGenre(gName)} sub={t.grow.cultTodaySub} />
          {artists.length > 0 && (
            <section className="section">
              <div className="sec-head"><h2>{t.search.topArtists}</h2></div>
              <div className="artist-row artist-scroll">
                {artists.map((ar) => (
                  <Link key={ar.id} className="artist-card" href={`/artista/${ar.id}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ar.picture_big ?? ar.picture_medium} alt="" loading="lazy" />
                    <b>{ar.name}</b>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <section className="section">
            <div className="sec-head"><h2>{t.search.topAlbums(gName)}</h2><span>{albums.length}</span></div>
            {albums.length ? <div className="grid">{albums.map((a) => <Poster key={a.id} a={a} />)}</div>
              : <p className="empty">{t.home.freshError}</p>}
          </section>
        </>
      )}
    </>
  );
}
