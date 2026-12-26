import Link from "next/link";
import type { Metadata } from "next";
import { leeBaja } from "@/lib/baja";
import { getT } from "@/lib/i18n-server";
import { uno } from "@/lib/rutas";

export async function generateMetadata(): Promise<Metadata> { const { t } = await getT(); return { title: t.mail.offTitle, robots: { index: false } }; }

/** Dejar el resumen semanal desde el enlace del correo. Abrirla no cambia nada: hay que pulsar el botón. */
export default async function Baja({ searchParams }: { searchParams: Promise<{ t?: string; hecho?: string; fallo?: string }> }) {
  const [q, { t }] = await Promise.all([searchParams, getT()]);
  const codigo = uno(q.t), hecho = uno(q.hecho) === "1", vale = !hecho && !!leeBaja(codigo);
  return (
    <div className="wrap">
      <section className="hello">
        <h1>{hecho ? t.mail.doneTitle : t.mail.offTitle}</h1>
        <p>{hecho ? t.mail.doneText : vale ? t.mail.offText : t.mail.badText}</p>
        {uno(q.fallo) && vale && <p className="form-error" role="alert">{t.errors.later}</p>}
        {vale
          ? <form method="post" action="/api/baja" style={{ marginTop: 18 }}><input type="hidden" name="t" value={codigo} /><button className="btn primary">{t.mail.offButton}</button></form>
          : <p><Link className="btn" href="/avisos">{t.mail.settings}</Link></p>}
      </section>
    </div>
  );
}
