import type { Metadata } from "next";
import Link from "next/link";
import { RF } from "@/components/LegalDoc";
import { getT } from "@/lib/i18n-server";
import { uno } from "@/lib/rutas";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.cuenta.pubT, description: t.cuenta.pubP }; }

/** Pública y sin sesión: es la dirección que piden Google Play y App Store. También despide a quien acaba de borrar la suya. */
export default async function BorrarCuenta({ searchParams }: { searchParams: Promise<{ hecho?: string }> }) {
  const [{ hecho }, { t }] = await Promise.all([searchParams, getT()]);
  const c = t.cuenta;
  if (uno(hecho)) return (
    <div className="wrap cuenta">
      <section className="hello"><h1>{c.hechoT}</h1><p role="status">{c.hechoP}</p></section>
      <section className="section"><Link className="btn" href="/">{t.nav.home}</Link></section>
    </div>
  );
  return (
    <div className="wrap legal cuenta">
      <section className="hello"><h1>{c.pubT}</h1><p>{c.pubP}</p></section>
      <section className="section">
        <ol>{c.pasos.map((p) => <li key={p}>{p}</li>)}</ol>
        <p><Link className="btn primary" href="/perfil/cuenta">{c.ir}</Link></p>
        <h2>{c.queT}</h2><ul>{c.que.map((p) => <li key={p}>{p}</li>)}</ul>
        <h2>{c.quedaT}</h2><ul>{c.queda.map((p) => <li key={p}>{p}</li>)}</ul>
        <h2>{c.sinT}</h2><p>{c.sin} <span dangerouslySetInnerHTML={{ __html: RF("email de contacto para privacidad") }} /></p>
      </section>
    </div>
  );
}
