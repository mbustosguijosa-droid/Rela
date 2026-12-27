"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toggleBlock } from "@/app/actions";
import { aviso } from "./Avisos";
import { useT } from "./I18n";
import { intenta } from "./alMomento";

/** Bloquear desde el perfil. No pregunta antes: el aviso trae «Deshacer», que se entiende mejor que una ventana. */
export function BlockButton({ userId, name, blocked }: { userId: string; name: string; blocked: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const pon = (on: boolean, deshacer = true) => start(async () => {
    const r = await intenta(toggleBlock(userId, on), t.errors.offline);
    if (!r.ok) { aviso(r.error, { fallo: true }); return; }
    aviso(on ? t.dm.blockedToast : t.dm.unblockedToast, on && deshacer ? { accion: { texto: t.dm.unblock, hacer: () => pon(false) } } : {});
    router.refresh();
  });
  return blocked ? (
    <div className="bloqueada">
      <p role="status">{t.dm.blockedProfile(name)}</p>
      <button type="button" className="btn" disabled={pending} onClick={() => pon(false)}>{t.dm.unblock}</button>
    </div>
  ) : <button type="button" className="linkbtn report-btn" disabled={pending} aria-label={t.dm.blockName(name)} onClick={() => pon(true)}>{t.dm.block}</button>;
}
