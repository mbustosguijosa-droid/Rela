"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/components/I18n";

/** Cuando una página falla (casi siempre porque el catálogo de Deezer no responde): qué pasa y cómo seguir. */
export default function ErrorPagina({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap">
      <section className="hello" role="alert">
        <h1>{t.fallo.title}</h1>
        <p>{t.fallo.text}</p>
        <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn primary" onClick={() => retry()}>{t.fallo.retry}</button>
          <Link className="btn" href="/">{t.nav.home}</Link>
        </p>
      </section>
    </div>
  );
}
