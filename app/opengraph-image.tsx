import { ImageResponse } from "next/og";
import { OG, OgBrand, OgFrame, C, H, ogFonts } from "@/lib/og";

export const size = OG;
export const contentType = "image/png";
export const alt = "Rela Music · puntúa tus discos canción a canción";

export default async function Image() {
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: "100%" }}>
        <OgBrand size={1.3} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ ...H, fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>Puntúa tus discos.</div>
          <div style={{ ...H, display: "flex", fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 1.1, borderBottom: `10px solid ${C.accent}`, alignSelf: "flex-start", paddingBottom: 6 }}>Canción a canción.</div>
        </div>
        <div style={{ fontSize: 26, letterSpacing: 4, color: C.muted }}>FOR REAL MUSIC LOVERS</div>
      </div>
    </OgFrame>,
    { ...OG, fonts: await ogFonts() },
  );
}
