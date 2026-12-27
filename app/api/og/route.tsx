import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getAlbum } from "@/lib/deezer";
import { supabaseServer } from "@/lib/supabase/server";
import { imagenDe } from "@/lib/dibuja-portada";
import { OgBrand, OgFrame, C, clip, H, ogFonts } from "@/lib/og";

// Imagen de vista previa (WhatsApp, Instagram, X…) para el enlace de la nota de una persona.
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("r") ?? "";
  const handle = (req.nextUrl.searchParams.get("u") ?? "").toLowerCase();
  const lang = req.nextUrl.searchParams.get("l") === "es" || !req.nextUrl.searchParams.get("l") ? "es" : "en";
  const a = /^\d+$/.test(id) ? await getAlbum(id) : null;
  if (!a) return new Response("No encontrado", { status: 404 });

  let score: number | null = null;
  let name = "";
  const sb = await supabaseServer();
  if (sb && /^[a-z0-9._]{3,24}$/.test(handle)) {
    const { data: p } = await sb.from("profiles").select("id, name").eq("handle", handle).maybeSingle();
    if (p) {
      name = p.name || handle;
      const { data: r } = await sb.from("ratings").select("overall").eq("user_id", p.id).eq("release_id", a.id).maybeSingle();
      score = r?.overall != null ? Number(r.overall) : null;
    }
  }
  const col = score == null ? C.muted : score >= 8 ? C.hi : score >= 6 ? "#b26a00" : C.lo;
  const label = lang === "en" ? (score != null ? `${name}'s score` : "Rate it on Rela") : (score != null ? `La nota de ${name}` : "Puntúalo en Rela");

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", alignItems: "center", gap: 54, padding: "0 64px", width: "100%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={await imagenDe(a.cover_big)} width={470} height={470} alt="" style={{ objectFit: "cover", border: `6px solid ${C.ink}`, boxShadow: `16px 16px 0 ${C.ink}` }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
            <OgBrand />
            <div style={{ display: "flex", fontSize: 22, letterSpacing: 3, background: C.ink, color: C.paper, padding: "5px 12px", alignSelf: "flex-start", marginTop: 18 }}>{label.toUpperCase()}</div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <div style={{ ...H, fontSize: 150, fontWeight: 800, color: col, lineHeight: 1, letterSpacing: -6 }}>{score != null ? (lang === "en" ? score.toFixed(1) : score.toFixed(1).replace(".", ",")) : "?"}</div>
              <div style={{ fontSize: 44, color: C.muted, marginLeft: 10 }}>/10</div>
            </div>
            <div style={{ ...H, fontSize: 50, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>{clip(a.title, 34)}</div>
            <div style={{ fontSize: 30, color: C.muted }}>{`${a.artist.name}${handle && score != null ? ` · @${handle}` : ""}`}</div>
          </div>
        </div>
      </OgFrame>
    ),
    { width: 1200, height: 630, fonts: await ogFonts(), headers: { "cache-control": "public, max-age=600, s-maxage=600" } },
  );
}
