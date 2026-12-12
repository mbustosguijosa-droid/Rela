"use client";

import { useEffect, useRef, useState } from "react";
import { importLocalRatings } from "@/app/actions";
import { useT } from "./I18n";
import type { RatingState } from "./TrackRater";

type Item = { id: number; r: RatingState };
const DONE = "rela:import:done";

/** Si alguien puntuó sin cuenta y luego entra, le ofrecemos pasar esas notas a su perfil.
 *  Se pregunta (el navegador puede ser compartido) y solo una vez por sesión. */
export function LocalImport() {
  const { t } = useT();
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const yes = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      if (!/sb-[^=]*auth-token/.test(document.cookie) || sessionStorage.getItem(DONE)) return;
      const found: Item[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); const m = k?.match(/^rela:rating:(\d+)$/);
        if (!m) continue;
        try { const r = JSON.parse(localStorage.getItem(k!)!) as RatingState; if (r && (Object.keys(r.tracks ?? {}).length || r.overall != null)) found.push({ id: +m[1], r }); } catch {}
      }
      if (found.length) setItems(found.slice(0, 30));
    } catch {}
  }, []);
  useEffect(() => { if (!items.length) return; const id = setTimeout(() => yes.current?.focus({ preventScroll: true }), 120); return () => clearTimeout(id); }, [items.length]);

  const finish = (ids: number[]) => {
    try { for (const id of ids) localStorage.removeItem(`rela:rating:${id}`); sessionStorage.setItem(DONE, "1"); } catch {}
    setItems([]);
  };
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 4200); };

  async function accept() {
    setBusy(true);
    try {
      const res = await importLocalRatings(items);
      if (!res.ok) { flash(res.error); try { sessionStorage.setItem(DONE, "1"); } catch {} setItems([]); return; }
      finish([...res.imported, ...res.skipped]);
      if (res.imported.length) flash(t.rater.imported(res.imported.length));
    } catch { try { sessionStorage.setItem(DONE, "1"); } catch {} setItems([]); }
    finally { setBusy(false); }
  }

  if (items.length) return (
    <div className="local-import" role="dialog" aria-labelledby="li-txt" aria-modal="false">
      <p id="li-txt">{t.rater.importAsk(items.length)}</p>
      <div className="li-acts">
        <button ref={yes} type="button" className="btn primary" disabled={busy} onClick={accept}>{t.rater.importYes}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => finish(items.map((x) => x.id))}>{t.rater.importNo}</button>
      </div>
    </div>
  );
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}
