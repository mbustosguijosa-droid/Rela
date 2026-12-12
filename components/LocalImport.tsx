"use client";

import { useEffect, useState } from "react";
import { importLocalRatings } from "@/app/actions";
import type { RatingState } from "./TrackRater";
import { useT } from "./I18n";

/** Si alguien puntuó sin cuenta y luego entra, sus notas del navegador pasan a su perfil (una vez por sesión). */
export function LocalImport() {
  const { t } = useT();
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const items: { id: number; r: RatingState }[] = [];
    try {
      if (!/sb-[^=]*auth-token/.test(document.cookie) || sessionStorage.getItem("rela:import:done")) return;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); const m = k?.match(/^rela:rating:(\d+)$/);
        if (m) { try { items.push({ id: +m[1], r: JSON.parse(localStorage.getItem(k!)!) }); } catch {} }
      }
      sessionStorage.setItem("rela:import:done", "1");
    } catch { return; }
    if (!items.length) return;
    importLocalRatings(items).then((res) => {
      if (!res.ok || !res.imported.length) return;
      try { for (const id of res.imported) localStorage.removeItem(`rela:rating:${id}`); } catch {}
      setMsg(t.rater.imported(res.imported.length));
      setTimeout(() => setMsg(null), 4200);
    }).catch(() => {});
  }, [t]);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}
