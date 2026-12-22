"use client";

import { track } from "./Analytics";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { intenta, useAlMomento } from "./alMomento";
import { connectLastfm, disconnectMusic, importLastfm, setShareListening } from "@/app/actions";

export function LastfmForm({ current }: { current: string | null }) {
  const { t } = useT();
  const router = useRouter();
  const [v, setV] = useState(current ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (current) return <Disconnect source="lastfm" />;
  return (
    <form className="lfm-form" onSubmit={(e) => { e.preventDefault(); setErr(null); start(async () => { const r = await intenta(connectLastfm(v), t.errors.offline); if (!r.ok) setErr(r.error); else router.refresh(); }); }}>
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={t.music.lfmPh} aria-label={t.music.lfmPh} autoComplete="off" />
      <button className="btn primary sm" disabled={pending || !v.trim()}>{pending ? "…" : t.music.lfmSave}</button>
      {err && <p className="form-error" role="alert">{err}</p>}
    </form>
  );
}

export function Disconnect({ source }: { source: "spotify" | "lastfm" }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  return <button type="button" className="btn sm" disabled={pending} onClick={() => start(async () => { const r = await intenta(disconnectMusic(source), t.errors.offline); if (r.ok) router.refresh(); else aviso(r.error, { fallo: true }); })}>{t.music.disconnect}</button>;
}

export function ShareToggle({ initial }: { initial: boolean }) {
  const { t } = useT();
  const [on, setOn] = useAlMomento(initial, setShareListening);
  return (
    <label className="share-toggle">
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
      <span><b>{t.music.share}</b><small className="muted">{t.music.shareHelp}</small></span>
    </label>
  );
}

export function ImportLastfm() {
  const { t } = useT();
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="lfm-import">
      <span><b>{t.music.importTitle}</b><small className="muted">{t.music.importHelp}</small></span>
      <button type="button" className="btn sm" disabled={pending} onClick={() => { setMsg(null); start(async () => {
        const r = await intenta(importLastfm(), t.errors.offline);
        setMsg(r.ok ? { ok: true, text: t.music.importDone(r.added, r.found) } : { ok: false, text: r.error });
        if (r.ok) { track("lastfm_import", { added: r.added }); router.refresh(); }
      }); }}>{pending ? t.music.importing : t.music.importBtn}</button>
      {msg && <p className={msg.ok ? "notice ok" : "form-error"} role="status">{msg.text}</p>}
    </div>
  );
}
