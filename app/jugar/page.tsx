import type { Metadata } from "next";
import { getT } from "@/lib/i18n-server";
import { ArtistSearch } from "@/components/ArtistSearch";
import { GameCards } from "@/components/GameCards";
import { EarsNav } from "@/components/EarsNav";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.play.title, description: t.play.sub }; }

/** Zona de juegos: buscador de artistas directo y todos los juegos. */
export default async function Jugar() {
  const { t } = await getT();
  return (
    <div className="wrap">
      <EarsNav t={t} on="jugar" />
      <section className="play-hero">
        <span className="kicker">{t.play.kicker}</span>
        <h1>{t.play.title}</h1>
        <p>{t.play.sub}</p>
        <ArtistSearch big autoFocus />
      </section>
      <GameCards t={t} />
    </div>
  );
}
