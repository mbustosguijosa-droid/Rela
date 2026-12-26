"use client";

import { BRAND } from "@/lib/brand";
import { useRef, useState } from "react";
import { useT } from "./I18n";
import { aviso } from "./Avisos";
import { Hecho } from "./Oficio";

export function CopyInvite() {
  const { t } = useT();
  const [done, setDone] = useState(false);
  const fin = useRef(0);
  return (
    <button className={`btn primary sm ${done ? "pulso" : ""}`} onClick={async () => {
      const url = window.location.origin;
      const data = { title: BRAND.name, text: t.friends.shareText, url };
      if (navigator.share) { try { await navigator.share(data); } catch { /* cancelado */ } return; }
      try { await navigator.clipboard.writeText(url); setDone(true); clearTimeout(fin.current); fin.current = window.setTimeout(() => setDone(false), 2500); }
      catch { aviso(url); } // sin permiso para copiar: al menos se ve el enlace
    }}>{done && <Hecho />}<span aria-live="polite">{done ? t.friends.copied : t.friends.share}</span></button>
  );
}
