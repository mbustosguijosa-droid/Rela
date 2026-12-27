import { ImageResponse } from "next/og";
import { supabaseServer } from "@/lib/supabase/server";
import { imagenDe } from "@/lib/dibuja-portada";
import { OG, OgBrand, OgFrame, C, clip, compact, H, ogFonts } from "@/lib/og";

export const size = OG;
export const contentType = "image/png";
export const alt = "Apuesta de oído en Rela Music";

/** El boleto de la apuesta para la vista previa del enlace (datos guardados, sin esperar a Deezer). */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: b } = sb && /^[0-9a-f-]{36}$/i.test(id) ? await sb.from("bets").select("*").eq("id", id).maybeSingle() : { data: null };
  const { data: who } = sb && b ? await sb.from("profiles").select("handle").eq("id", b.user_id).maybeSingle() : { data: null };
  const status = b?.status ?? "open";
  const label = status === "won" ? `ACERTADA ×${b?.multiplier}` : status === "lost" ? "FALLADA" : "EN JUEGO";
  const col = status === "won" ? C.hi : status === "lost" ? C.lo : C.accent;
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", flexDirection: "column", padding: "48px 64px", width: "100%", gap: 28 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <OgBrand />
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, background: C.ink, color: C.paper, padding: "6px 14px" }}>APUESTA DE OÍDO</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 40, background: C.card, border: `5px solid ${C.ink}`, boxShadow: `14px 14px 0 ${C.ink}`, padding: "34px 40px", flex: 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {b?.picture_url ? <img src={await imagenDe(b.picture_url)} width={230} height={230} alt="" style={{ borderRadius: 115, border: `6px solid ${C.ink}`, objectFit: "cover" }} /> : <div style={{ width: 230, height: 230, borderRadius: 115, background: C.accent }} />}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 12 }}>
            <div style={{ ...H, fontSize: 64, fontWeight: 800, letterSpacing: -2, lineHeight: 1 }}>{clip(b?.artist_name ?? "Rela", 22)}</div>
            <div style={{ fontSize: 30, color: C.muted }}>{b ? `Apostada con ${compact(b.fans_start)} fans · objetivo ×${b.multiplier}: ${compact(b.target)}` : ""}</div>
            <div style={{ display: "flex", marginTop: 14, alignSelf: "flex-start", fontSize: 46, fontWeight: 800, color: col, border: `6px solid ${col}`, padding: "6px 20px", transform: "rotate(-4deg)" }}>{label}</div>
            {who && <div style={{ fontSize: 28, marginTop: 10 }}>{`@${who.handle}`}</div>}
          </div>
        </div>
      </div>
    </OgFrame>,
    { ...OG, fonts: await ogFonts() },
  );
}
