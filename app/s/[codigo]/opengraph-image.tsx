import { ImageResponse } from "next/og";
import { tinta } from "@/lib/cierre";
import { getT } from "@/lib/i18n-server";
import { C, clip, H, OG, OgBrand, OgFrame, ogFonts } from "@/lib/og";
import { vistaSobre } from "@/lib/sobres";

export const size = OG;
export const contentType = "image/png";
export const alt = "Un disco cerrado en Rela";

// Las mismas seis tintas de las fundas, con los colores de serie: papel y letras
const TINTAS = [[C.accent, C.ink], ["#5b3cf0", "#ffffff"], [C.ink, C.paper], ["#1c6b41", C.paper], ["#f7c7b0", C.ink], [C.card, C.ink]];

/** La vista previa del enlace: la funda precintada. Aquí no entra ninguna nota, ni siquiera para el tamaño de algo. */
export default async function Image({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const [v, { t }] = await Promise.all([vistaSobre(codigo), getT()]), x = t.destape;
  const [papel, letra] = TINTAS[tinta(v?.semilla ?? 0)];
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", alignItems: "center", gap: 64, padding: "0 72px", width: "100%" }}>
        <div style={{ display: "flex", position: "relative", width: 440, height: 440, background: papel, border: `5px solid ${C.ink}`, flexShrink: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "28px 30px", color: letra, width: 430 }}>
            <div style={{ ...H, fontSize: (v?.titulo.length ?? 0) > 22 ? 38 : 56, fontWeight: 800, letterSpacing: -2, lineHeight: 1 }}>{clip(v?.titulo ?? "", 44)}</div>
            <div style={{ fontSize: 24 }}>{clip(v?.artista ?? "", 30)}</div>
          </div>
          <div style={{ position: "absolute", left: -14, right: -14, top: 212, height: 172, display: "flex", flexDirection: "column", background: C.card, border: `5px solid ${C.ink}` }}>
            <div style={{ display: "flex", fontSize: 24, padding: "10px 22px", color: C.muted }}>{x.kicker}</div>
            <div style={{ display: "flex", height: 26, background: C.accent, borderTop: `4px dashed ${C.ink}`, borderBottom: `4px dashed ${C.ink}` }} />
            <div style={{ ...H, display: "flex", fontSize: 30, fontWeight: 800, letterSpacing: -1, padding: "16px 22px" }}>{x.guessTitle}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, flex: 1 }}>
          <OgBrand />
          <div style={{ ...H, fontSize: 60, fontWeight: 800, letterSpacing: -3, lineHeight: 1.04 }}>{v ? x.sends(clip(v.de.nombre, 22)) : x.gone}</div>
          {v ? <div style={{ fontSize: 30, color: C.muted, lineHeight: 1.35 }}>{x.yoursSub.split(".")[0] + "."}</div> : null}
        </div>
      </div>
    </OgFrame>,
    { ...OG, fonts: await ogFonts(), headers: { "Cache-Control": "private, no-store" } },
  );
}
