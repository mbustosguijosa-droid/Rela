"use client";

import { useEffect, useState } from "react";

/** Un solo reproductor para toda la web: al darle a otra canción, la anterior se para. */
let audio: HTMLAudioElement | null = null;
let current: string | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function playPreview(src: string, maxSeconds = 30) {
  if (!audio) {
    audio = new Audio(); audio.preload = "none";
    audio.addEventListener("ended", () => { current = null; emit(); });
    audio.addEventListener("timeupdate", () => { if (audio && audio.currentTime >= maxLen) { audio.pause(); current = null; } emit(); });
  }
  maxLen = maxSeconds;
  if (current === src && !audio.paused) { audio.pause(); current = null; emit(); return; }
  audio.src = src; audio.currentTime = 0; current = src;
  audio.play().catch(() => { current = null; emit(); });
  emit();
}
let maxLen = 30;
export function stopPreview() { audio?.pause(); current = null; emit(); }

export function usePlaying(src: string) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  const on = current === src && !!audio && !audio.paused;
  return { on, progress: on && audio ? audio.currentTime / Math.min(maxLen, audio.duration || 30) : 0 };
}

/** Botón de escuchar 30 s, con un anillo que se llena mientras suena. */
export function PreviewButton({ src, label, n }: { src: string | null | undefined; label: string; n?: number }) {
  const { on, progress } = usePlaying(src ?? "");
  if (!src) return n != null ? <span className="n">{n}</span> : null;
  return (
    <button type="button" className={`pv ${on ? "on" : ""}`} aria-label={label} aria-pressed={on} title={label} onClick={() => playPreview(src)}>
      {n != null && <span className="pv-n">{n}</span>}
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" className="pv-track" />
        <circle cx="12" cy="12" r="10" className="pv-ring" style={{ strokeDashoffset: 63 - 63 * progress }} />
        <path d="M10 8l6 4-6 4z" className="pv-ic fill pv-play" /><path d="M9.5 8v8M14.5 8v8" className="pv-ic pv-pausa" />
      </svg>
    </button>
  );
}
