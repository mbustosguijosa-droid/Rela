import { colorSeguro, fotoSegura } from "@/lib/imagenes";

type P = { name?: string | null; handle?: string | null; avatar_url?: string | null; accent?: string | null };

export function Avatar({ p, size = 32, ring = false }: { p: P | null | undefined; size?: number; ring?: boolean }) {
  const foto = fotoSegura(p?.avatar_url), color = colorSeguro(p?.accent);
  const style: React.CSSProperties = {
    width: size, height: size, borderRadius: "50%", flex: "none", objectFit: "cover",
    boxShadow: ring ? `0 0 0 ${Math.max(2, size / 30)}px var(--bg), 0 0 0 ${Math.max(4, size / 15)}px ${color}` : undefined,
  };
  if (foto)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={foto} alt="" width={size} height={size} style={style} referrerPolicy="no-referrer" />;
  const letter = (p?.name || p?.handle || "?").trim()[0]?.toUpperCase() ?? "?";
  return (
    <span aria-hidden="true" style={{ ...style, display: "inline-grid", placeItems: "center", background: color, color: "#1b1424", fontFamily: "var(--f-display)", fontWeight: 800, fontSize: size * 0.45 }}>
      {letter}
    </span>
  );
}
