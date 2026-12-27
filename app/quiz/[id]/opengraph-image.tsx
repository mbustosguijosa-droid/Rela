import { ImageResponse } from "next/og";
import { getArtist } from "@/lib/deezer";
import { imagenDe } from "@/lib/dibuja-portada";
import { OG, OgBrand, OgFrame, C, clip, H, ogFonts } from "@/lib/og";

export const size = OG;
export const contentType = "image/png";
export const alt = "Quiz de artistas en Rela Music";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ar = /^\d+$/.test(id) ? await getArtist(id) : null;
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", alignItems: "center", gap: 50, padding: "54px 72px", width: "100%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ar?.picture_big ? <img src={await imagenDe(ar.picture_big)} width={330} height={330} alt="" style={{ borderRadius: 165, border: `8px solid ${C.ink}`, objectFit: "cover" }} /> : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 22, flex: 1 }}>
          <OgBrand />
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 3, background: C.ink, color: C.paper, padding: "6px 14px", alignSelf: "flex-start" }}>QUIZ</div>
          <div style={{ ...H, fontSize: 70, fontWeight: 800, letterSpacing: -3, lineHeight: 1.02 }}>{`¿Cuánto sabes de ${clip(ar?.name ?? "tus artistas", 24)}?`}</div>
          <div style={{ fontSize: 30, color: C.muted }}>8 preguntas · algunas escuchando · te reto</div>
        </div>
      </div>
    </OgFrame>,
    { ...OG, fonts: await ogFonts() },
  );
}
