import type { Dict } from "@/lib/i18n";

/** «Cómo funciona» en tres pasos, igual en todas las secciones nuevas: se lee de un vistazo bajo el título. */
export function HowSteps({ t, steps }: { t: Dict; steps: string[][] }) {
  return (
    <ol className="how-steps" aria-label={t.how.title}>
      {steps.map(([title, text], i) => (
        <li key={title}><span className="hs-n" aria-hidden="true">A{i + 1}</span><b>{title}</b><small>{text}</small></li>
      ))}
    </ol>
  );
}
