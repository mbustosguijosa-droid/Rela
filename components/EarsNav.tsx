import type { Dict } from "@/lib/i18n";
import { EarsTabs } from "./EarsTabs";

export type EarsTab = "jugar" | "oidos" | "apuestas" | "quiz" | "pasaporte" | "gemelos" | "frecuencias";

/** Pestañas de la zona de juegos. Las etiquetas se calculan aquí (servidor) y la píldora animada vive en EarsTabs. */
export function EarsNav({ t, on }: { t: Dict; on: EarsTab }) {
  const tabs: { k: EarsTab; href: string; label: string }[] = [
    { k: "jugar", href: "/jugar", label: t.play.nav },
    { k: "quiz", href: "/quiz", label: t.quiz.nav },
    { k: "apuestas", href: "/apuestas", label: t.bets.nav },
    { k: "oidos", href: "/oidos", label: t.early.nav },
    { k: "pasaporte", href: "/pasaporte", label: t.passport.nav },
    { k: "gemelos", href: "/gemelos", label: t.play.games.twins[0] },
    { k: "frecuencias", href: "/frecuencias", label: t.freq.title },
  ];
  return <EarsTabs tabs={tabs} on={on} label={t.play.navLabel} />;
}
