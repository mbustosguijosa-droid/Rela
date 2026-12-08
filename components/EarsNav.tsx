import Link from "next/link";
import type { Dict } from "@/lib/i18n";

/** Pestañas de la zona de oídos: clasificación y apuestas. */
export function EarsNav({ t, on }: { t: Dict; on: "oidos" | "apuestas" | "quiz" }) {
  return (
    <nav className="ears-nav" aria-label={t.early.nav}>
      <Link href="/oidos" className={on === "oidos" ? "on" : ""} aria-current={on === "oidos" ? "page" : undefined}>{t.early.rankTitle}</Link>
      <Link href="/apuestas" className={on === "apuestas" ? "on" : ""} aria-current={on === "apuestas" ? "page" : undefined}>{t.bets.title}</Link>
      <Link href="/quiz" className={on === "quiz" ? "on" : ""} aria-current={on === "quiz" ? "page" : undefined}>{t.quiz.global}</Link>
    </nav>
  );
}
