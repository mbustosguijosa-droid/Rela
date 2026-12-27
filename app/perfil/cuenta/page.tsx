import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DeleteAccount } from "@/components/DeleteAccount";
import { getViewer } from "@/lib/auth";
import { activePlans } from "@/lib/billing";
import { destinoDeClubes, type Destino } from "@/lib/cuenta";
import { getT } from "@/lib/i18n-server";
import { logTech } from "@/lib/log";
import { uno } from "@/lib/rutas";

export const maxDuration = 60; // también para el borrado, que se lanza desde aquí
export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.cuenta.title, robots: { index: false } }; }

export default async function Cuenta({ searchParams }: { searchParams: Promise<{ datos?: string }> }) {
  const [{ datos }, { sb, user, profile }, { t }] = await Promise.all([searchParams, getViewer(), getT()]);
  if (!sb || !user || !profile) redirect("/entrar?next=/perfil/cuenta");
  const c = t.cuenta, fallo = uno(datos);
  const cuantos = (tabla: string) => sb.from(tabla).select("*", { count: "exact", head: true }).eq("user_id", user.id);
  const [{ count: notas }, { count: resenas }, planes, clubs] = await Promise.all([
    cuantos("ratings"), cuantos("reviews"), activePlans(sb, user.id),
    destinoDeClubes(sb, user.id).catch((e: Error): Destino[] => { logTech("tu cuenta", e.message); return []; }),
  ]);
  return (
    <div className="wrap cuenta">
      <section className="hello"><h1>{c.title}</h1><p>{c.intro}</p></section>
      <section className="section">
        <h2>{c.datosT}</h2>
        <p>{c.datosP}</p>
        {fallo && <p className="form-error" role="alert">{fallo === "espera" ? c.datosEspera : c.datosNo}</p>}
        {/* No es un <Link>: es un archivo, y Next lo pediría por adelantado */}
        <a className="btn" href="/api/cuenta/datos">{c.datosB}</a>
      </section>
      <section className="section">
        <h2>{c.borrarT}</h2>
        <p>{c.borrarP}</p>
        <ul className="se-va">
          <li>{c.lista(notas ?? 0, resenas ?? 0)}</li>
          <li>{c.otros}</li>
          <li>{c.chats}</li>
          {clubs.map((x) => <li key={x.id} data-queda={!!x.hereda || undefined}>{x.hereda ? c.pasa(x.name, x.hereda.quien) : c.cierra(x.name)}</li>)}
        </ul>
        {planes.length > 0 && <p className="notice warn">{c.plan} <a href="/api/billing">{t.pro.manage}</a></p>}
        <DeleteAccount handle={profile.handle} />
        <p className="muted small"><Link href="/borrar-cuenta">{c.pubT}</Link></p>
      </section>
    </div>
  );
}
