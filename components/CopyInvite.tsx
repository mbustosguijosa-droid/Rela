"use client";

import { BRAND } from "@/lib/brand";
import { useState } from "react";
import { useT } from "./I18n";
import { Hecho } from "./Oficio";

export function CopyInvite() {
  const { t } = useT();
  const [done, setDone] = useState(false);
  return (
    <button className={`btn primary sm ${done ? "pulso" : ""}`} onClick={async () => {
      const url = window.location.origin;
      const data = { title: BRAND.name, text: t.friends.shareText, url };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500); }
      } catch { /* cancelado */ }
    }}>{done && <Hecho />}<span aria-live="polite">{done ? t.friends.copied : t.friends.share}</span></button>
  );
}
