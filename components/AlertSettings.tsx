"use client";

import { useEffect, useState, useTransition } from "react";
import { useT } from "./I18n";
import { removePushSub, savePushSub, setEmailDigest } from "@/app/actions";

const b64 = (s: string) => { const p = "=".repeat((4 - (s.length % 4)) % 4); const raw = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
const key = (k: ArrayBuffer | null) => (k ? btoa(String.fromCharCode(...new Uint8Array(k))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");

/** Interruptores de avisos: al móvil (si hay clave VAPID) y resumen semanal por correo (si hay Resend). */
export function AlertSettings({ vapid, email }: { vapid: string | null; email: boolean | null }) {
  const { t } = useT();
  const [push, setPush] = useState<"off" | "on" | "blocked" | "unsupported" | "loading">("loading");
  const [mail, setMail] = useState(email ?? false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!vapid) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { setPush("unsupported"); return; }
    if (Notification.permission === "denied") { setPush("blocked"); return; }
    navigator.serviceWorker.getRegistration("/sw.js").then((r) => r?.pushManager.getSubscription()).then((s) => setPush(s ? "on" : "off")).catch(() => setPush("off"));
  }, [vapid]);

  const togglePush = () => start(async () => {
    setErr(null);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const cur = await reg.pushManager.getSubscription();
      if (cur) { await removePushSub(cur.endpoint); await cur.unsubscribe(); setPush("off"); return; }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setPush(perm === "denied" ? "blocked" : "off"); return; }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(vapid!) });
      const r = await savePushSub({ endpoint: sub.endpoint, p256dh: key(sub.getKey("p256dh")), auth: key(sub.getKey("auth")) });
      if (!r.ok) { await sub.unsubscribe(); setErr(r.error); return; }
      setPush("on");
    } catch { setErr(t.alerts.fail); }
  });

  if (!vapid && email == null) return null;
  return (
    <section className="section alerts">
      <h2 className="alerts-h">{t.alerts.title}</h2>
      {vapid && (
        <div className="alert-row">
          <span><b>{t.alerts.push}</b><small className="muted">{push === "blocked" ? t.alerts.blocked : push === "unsupported" ? t.alerts.unsupported : t.alerts.pushHelp}</small></span>
          {push !== "blocked" && push !== "unsupported" && (
            <button type="button" className={`btn sm ${push === "on" ? "" : "primary"}`} disabled={pending || push === "loading"} onClick={togglePush} aria-pressed={push === "on"}>
              {pending ? "…" : push === "on" ? t.alerts.off : t.alerts.on}
            </button>
          )}
        </div>
      )}
      {email != null && (
        <label className="alert-row">
          <span><b>{t.alerts.email}</b><small className="muted">{t.alerts.emailHelp}</small></span>
          <input type="checkbox" checked={mail} onChange={(e) => { const n = e.target.checked; setMail(n); start(async () => { const r = await setEmailDigest(n); if (!r.ok) setMail(!n); }); }} />
        </label>
      )}
      {err && <p className="form-error" role="alert">{err}</p>}
    </section>
  );
}
