import type { Metadata } from "next";
import Link from "next/link";
import { MiSobre } from "@/components/sobre/MiSobre";
import { Sobre } from "@/components/sobre/Sobre";
import { getT } from "@/lib/i18n-server";
import { vistaSobre } from "@/lib/sobres";

type Props = { params: Promise<{ codigo: string }>; searchParams: Promise<{ r?: string }> };

/** Fuera de los buscadores: el enlace es de quien lo recibe. Y ni una nota en los metadatos. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ codigo }, { t }] = await Promise.all([params, getT()]);
  const v = await vistaSobre(codigo), x = t.destape;
  if (!v) return { title: x.gone, robots: { index: false, follow: false } };
  const title = x.sends(v.de.nombre), description = x.metaDesc(v.titulo, v.artista);
  return { title, description, robots: { index: false, follow: false }, referrer: "same-origin", openGraph: { title, description, url: `/s/${codigo}` }, twitter: { card: "summary_large_image", title, description } };
}

export default async function PaginaSobre({ params, searchParams }: Props) {
  const [{ codigo }, { r }, { t }] = await Promise.all([params, searchParams, getT()]);
  const v = await vistaSobre(codigo), x = t.destape;
  return (
    <div className="wrap">
      {!v ? <div className="sb"><h1>{x.gone}</h1><p className="sb-sub">{x.goneSub}</p><p><Link className="btn primary" href="/buscar">{x.goneCta}</Link></p></div>
        : v.soy === "emisor" ? <MiSobre v0={v} abierta={typeof r === "string" ? r : null} /> : <Sobre v0={v} />}
    </div>
  );
}
