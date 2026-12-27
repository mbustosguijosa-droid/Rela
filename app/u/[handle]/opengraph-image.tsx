import { colorSeguro, fotoSegura } from "@/lib/imagenes";
import { ImageResponse } from "next/og";
import { supabaseServer } from "@/lib/supabase/server";
import { imagenDe } from "@/lib/dibuja-portada";
import { OG, OgBrand, OgFrame, C, clip, H, ogFonts } from "@/lib/og";

export const size = OG;
export const contentType = "image/png";
export const alt = "Perfil en Rela Music";

/** Perfil para la vista previa: foto, nombre, cuántos discos ha puntuado y su top 4. */
export default async function Image({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const sb = await supabaseServer();
  const { data: p } = sb ? await sb.from("profiles").select("id, handle, name, avatar_url, accent, favorites, bio").eq("handle", handle.toLowerCase()).maybeSingle() : { data: null };
  const [{ count }, { data: favs }] = sb && p ? await Promise.all([
    sb.from("ratings").select("user_id", { count: "exact", head: true }).eq("user_id", p.id),
    (p.favorites ?? []).length ? sb.from("releases").select("id, cover_url").in("id", p.favorites) : Promise.resolve({ data: [] }),
  ]) : [{ count: 0 }, { data: [] }];
  const portadas = await Promise.all((favs ?? []).slice(0, 4).map(async (f: { id: number; cover_url: string | null }) => ({ id: f.id, cover_url: f.cover_url && await imagenDe(f.cover_url) })));
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "54px 64px", width: "100%" }}>
        <OgBrand />
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {fotoSegura(p?.avatar_url) ? <img src={fotoSegura(p?.avatar_url)!} width={190} height={190} alt="" style={{ borderRadius: 95, border: `6px solid ${C.ink}`, objectFit: "cover" }} /> : <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 190, height: 190, borderRadius: 95, background: colorSeguro(p?.accent, C.accent), border: `6px solid ${C.ink}`, fontSize: 90, fontWeight: 800 }}>{(p?.name || handle)[0]?.toUpperCase()}</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ ...H, fontSize: 72, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{clip(p?.name || handle, 20)}</div>
            <div style={{ fontSize: 32, color: C.muted }}>{`@${p?.handle ?? handle} · ${count ?? 0} discos puntuados`}</div>
            {p?.bio && <div style={{ fontSize: 26, color: C.ink, marginTop: 6 }}>{clip(p.bio, 70)}</div>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          {portadas.map((f) => (
            // eslint-disable-next-line @next/next/no-img-element
            f.cover_url ? <img key={f.id} src={f.cover_url} width={120} height={120} alt="" style={{ border: `4px solid ${C.ink}` }} /> : null
          ))}
        </div>
      </div>
    </OgFrame>,
    { ...OG, fonts: await ogFonts() },
  );
}
