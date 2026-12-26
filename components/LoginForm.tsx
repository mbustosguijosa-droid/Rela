"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useT } from "./I18n";
import { EmptyState } from "./EmptyState";

export function LoginForm({ next = "/" }: { next?: string }) {
  const { t, lang } = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  /** Sin aceptar términos y privacidad no se entra: avisa y lleva el foco a la casilla */
  const accepted = () => { if (ok) return true; setError(t.login.mustAccept); document.getElementById("acepto")?.focus(); return false; };
  const sb = supabaseBrowser();
  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  if (!sb) return <EmptyState icon="key" title={t.empty.accountsTitle} text={t.empty.accountsText} cta={{ href: "/buscar", label: t.empty.accountsCta }} />;

  async function google() {
    if (!accepted()) return;
    setError(null);
    const { error } = await sb!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
    if (error) setError(error.message.includes("not enabled") ? t.login.googleOff : t.errors.later);
  }

  async function byEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted()) return;
    setError(null); setState("sending");
    const { error } = await sb!.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo() } });
    if (error) { setState("idle"); setError(error.message.toLowerCase().includes("rate") ? t.login.rate : t.errors.later); return; }
    setState("sent");
  }

  return (
    <div className="login-card">
      {/* Aceptación de términos y privacidad: casilla sin marcar de serie (RGPD art. 7) */}
      <label className="login-legal" htmlFor="acepto">
        <input id="acepto" type="checkbox" checked={ok} onChange={(e) => { setOk(e.target.checked); if (e.target.checked) setError(null); }} />
        <span>{t.login.legal[0]} <a href="/terminos" target="_blank">{t.login.legal[1]}</a> {t.login.legal[2]} <a href="/privacidad" target="_blank">{t.login.legal[3]}</a>{/^[.,;!]/.test(t.login.legal[4]) ? "" : " "}{t.login.legal[4]}</span>
      </label>
      <button className="btn google" onClick={google} type="button">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12S6.6 21.7 12 21.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"/></svg>
        {t.login.google}
      </button>
      <div className="or"><span>{t.login.orEmail}</span></div>
      {state === "sent" ? (
        <p className="sent">{t.login.sent(email)}</p>
      ) : (
        <form onSubmit={byEmail} className="login-email">
          <label className="lbl" htmlFor="email">{t.login.email}</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={lang === "es" ? "tu@email.com" : "you@email.com"} autoComplete="email" />
          <button className="btn primary" disabled={state === "sending"}>{state === "sending" ? t.login.sending : t.login.sendLink}</button>
        </form>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>{t.login.noPasswords}</p>
    </div>
  );
}
