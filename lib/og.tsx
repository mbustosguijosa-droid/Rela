import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { SITE } from "./site";

/** Las portadas propias tienen dirección relativa y estas imágenes las piden desde el servidor: necesitan la completa. */
export const absoluta = (u: string, base = SITE) => (u.startsWith("/") ? base + u : u);

/** Piezas comunes de las imágenes para compartir (1200×630, estilo fanzine de papel). */
export const OG = { width: 1200, height: 630 };
export const C = { paper: "#f2ecdf", card: "#fbf7ee", ink: "#1b1814", muted: "#6a6158", accent: "#ff6a3d", hi: "#1c8a50", lo: "#d0392b" };

/** Marca de Rela: corchea con cabeza de vinilo + nombre. */
export function OgBrand({ size = 1 }: { size?: number }) {
  const s = (n: number) => n * size;
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: s(12) }}>
      <div style={{ display: "flex", position: "relative", width: s(44), height: s(48) }}>
        <div style={{ position: "absolute", left: s(26), top: 0, width: s(5), height: s(36), background: C.ink, borderRadius: s(3) }} />
        <div style={{ position: "absolute", left: s(26), top: 0, width: s(14), height: s(16), borderTop: `${s(5)}px solid ${C.ink}`, borderRight: `${s(5)}px solid ${C.ink}`, borderTopRightRadius: s(14) }} />
        <div style={{ position: "absolute", left: 0, top: s(18), width: s(32), height: s(32), borderRadius: s(16), background: C.accent, border: `${s(4)}px solid ${C.ink}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: s(9), height: s(9), borderRadius: s(5), background: C.ink }} />
        </div>
      </div>
      <div style={{ ...H, fontSize: s(40), fontWeight: 800, letterSpacing: -2, color: C.ink, lineHeight: 1 }}>rela</div>
      <div style={{ fontSize: s(14), letterSpacing: 3, color: C.muted, marginBottom: s(4) }}>MUSIC</div>
    </div>
  );
}

/** Marco: papel, pentagrama de fondo y una nota del color de Rela. */
export function OgFrame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.paper, color: C.ink, fontFamily: "sans-serif" }}>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 70 + i * 16, height: 2, background: "rgba(27,24,20,.08)" }} />)}
      <div style={{ position: "absolute", right: 90, top: 92, width: 22, height: 22, borderRadius: 11, background: C.accent }} />
      {children}
    </div>
  );
}

export const clip = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + "…" : t);
export const compact = (n: number) => new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/** Tipografía de los títulos (Bricolage Grotesque 800, licencia OFL), incluida en el proyecto. */
let fontData: Promise<Buffer> | null = null;
export async function ogFonts() {
  fontData ??= readFile(join(process.cwd(), "assets/bricolage-800.ttf"));
  try { return [{ name: "Bricolage", data: await fontData, weight: 800 as const, style: "normal" as const }]; } catch { return []; }
}
export const H = { fontFamily: "Bricolage" };
