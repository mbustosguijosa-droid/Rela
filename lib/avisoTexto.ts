import type { Dict } from "./i18n";

export type Aviso = { user_id: string; actor_id: string | null; kind: string; release_id: number | null; detail: string | null };

/** Texto corto de un aviso, para el móvil y el correo, en el idioma de quien lo recibe. `num` escribe una nota como en su idioma. */
export function textoAviso(t: Dict, n: Aviso, actor: { name: string; handle: string } | null, disco: { title: string; artist_name: string } | null, num: (x: number) => string): { title: string; body: string; url: string } | null {
  const who = actor ? actor.name || "@" + actor.handle : t.push.someone;
  const disc = disco ? `${disco.title} · ${disco.artist_name}` : "";
  const album = n.release_id ? `/album/${n.release_id}` : "/avisos";
  const perfil = (si_no: string) => (actor ? `/u/${actor.handle}` : si_no);
  const [a, id, x] = (n.detail ?? "||").split("|");
  switch (n.kind) {
    case "like": return { title: who, body: `${t.grow.nLike} ${disc}`, url: album };
    case "react": return { title: who, body: `${t.grow.nReact} ${disc}`, url: album };
    case "reply": return { title: who, body: `${t.grow.nReply} ${disc}${n.detail ? ` — “${n.detail.slice(0, 80)}”` : ""}`, url: album };
    case "follow": return { title: who, body: t.grow.nFollow, url: perfil("/avisos") };
    case "fav_rated": return { title: who, body: `${t.grow.nFavRated(num(Number(n.detail)))} ${disc}`, url: album };
    case "wave": return { title: who, body: t.freq.notifWave(t.freq.waves[(n.detail ?? "oido") as "oido"] ?? ""), url: perfil("/frecuencias") };
    case "wave_match": return { title: t.push.match, body: `${who} ${t.freq.notifMatch}`, url: perfil("/frecuencias") };
    case "sobre": { const [c, r, ...d] = (n.detail ?? "||").split("|"); return { title: actor ? who : "Rela", body: `${actor ? t.destape.notif : t.destape.notifGuest} «${d.join("|")}»`, url: `/s/${c}?r=${r}` }; }
    case "early": return { title: t.push.early, body: t.early.notif(a, x), url: `/artista/${id}` };
    case "bet_won": return { title: t.push.betWon, body: t.bets.notifWon(a), url: `/apuesta/${id}` };
    case "bet_lost": return { title: t.push.betLost, body: t.bets.notifLost(a), url: `/apuesta/${id}` };
    default: return null;
  }
}
