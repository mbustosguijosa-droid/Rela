"use client";

import { aviso } from "../Avisos";
import { track } from "../Analytics";
import { useT } from "../I18n";
import { SITE } from "@/lib/site";
import { tinta } from "@/lib/cierre";
import { Letras } from "../Funda";

/** La faja: una tira de papel que envuelve la funda y tapa la curva, como el obi de los discos japoneses. Con `rasga` lleva la tirilla. */
export function Faja({ kicker, lema, children }: { kicker: string; lema: string; children?: React.ReactNode }) {
  return (
    <span className="faja">
      <span className="faja-a"><small>{kicker}</small></span>
      {children ?? <span className="faja-tira" aria-hidden="true" />}
      <span className="faja-b"><b>{lema}</b></span>
    </span>
  );
}

/** La funda vista de frente y precintada. No sabe ninguna nota: ni las lleva ni deja un hueco que las delate. */
export function FundaCerrada({ semilla, titulo, artista, children, clase = "" }: { semilla: number; titulo: string; artista: string; children?: React.ReactNode; clase?: string }) {
  const { t } = useT(), x = t.destape;
  return (
    <span className={`fc tinta-${tinta(semilla)} ${clase}`}>
      <span className="fd-suelo" aria-hidden="true" />
      <span className="fc-frente"><Letras title={titulo} artist={artista} /></span>
      {children ?? <Faja kicker={x.kicker} lema={x.guessTitle} />}
    </span>
  );
}

/** Enviar el enlace con el menú del móvil; donde no lo hay, se copia. */
export function useEnviar(codigo: string, titulo: string, n: number) {
  const { t } = useT(), x = t.destape;
  const url = `${SITE}/s/${codigo}`, texto = x.message(titulo, n);
  const copia = async () => {
    try { await navigator.clipboard.writeText(`${texto} ${url}`); aviso(x.copied); track("envelope_sent", { via: "copy" }); }
    catch { window.prompt(x.copy, url); }
  };
  const envia = async () => {
    if (!navigator.share) return copia();
    try { await navigator.share({ text: texto, url }); track("envelope_sent", { via: "share" }); } catch (e) { if ((e as Error).name !== "AbortError") await copia(); }
  };
  return { envia, copia };
}
