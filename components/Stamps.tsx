import Link from "next/link";
import type { Dict } from "@/lib/i18n";
import { smallRoom, type Concert } from "@/lib/passport";
import { RemoveConcert } from "./RemoveConcert";

/** Sellos del pasaporte: cada uno con su giro y su color, como sellos de goma de verdad. */
export function Stamps({ list, t, locale, own = false, limit }: { list: Concert[]; t: Dict; locale: string; own?: boolean; limit?: number }) {
  const hues = ["#d0392b", "#1d6cb5", "#1c8a50", "#6a49cf", "#b26a00", "#c2185b"];
  return (
    <div className="stamps">
      {list.slice(0, limit ?? list.length).map((c, i) => {
        const h = [...c.artist_id.toString()].reduce((a, d) => a + Number(d), 0);
        const color = hues[h % hues.length];
        const date = new Date(c.seen_on + "T12:00").toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
        return (
          <div key={c.id} className={`stamp-card ${smallRoom(c) ? "small" : ""}`} style={{ ["--c" as string]: color, ["--r" as string]: `${((h + i) % 7) - 3}deg` }}>
            <Link href={`/artista/${c.artist_id}`} className="stamp-in">
              <small>{c.city || "·"}</small>
              <b>{c.artist_name}</b>
              <span>{date}</span>
              {c.venue && <em>{c.venue}</em>}
              {smallRoom(c) && <i>{t.passport.small}</i>}
            </Link>
            {own && <RemoveConcert id={c.id} label={t.passport.remove} />}
          </div>
        );
      })}
    </div>
  );
}
