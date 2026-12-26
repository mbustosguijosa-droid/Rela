/**
 * Marca de Rela Music: una corchea cuya cabeza es un vinilo (escuchar discos y puntuarlos).
 * El vinilo usa el color elegido; la plica y el corchete, el color del texto.
 */
export function NoteMark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 34 34" width={size} height={size} aria-hidden="true" className="note-mark">
      <path className="nm-flag" d="M21.6 4.2c0 4.6 7.2 6.1 7.2 12.2 0 1.6-.5 3-1.3 4.1" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path className="nm-stem" d="M21.6 23.4V4.2" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <g className="nm-disc">
        <circle cx="13.6" cy="23.4" r="8.4" style={{ fill: "var(--accent)" }} stroke="currentColor" strokeWidth="2.2" />
        <circle cx="13.6" cy="23.4" r="5.2" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth=".8" />
        <circle cx="13.6" cy="23.4" r="2.6" fill="currentColor" />
        <circle cx="13.6" cy="23.4" r=".9" style={{ fill: "var(--accent)" }} />
      </g>
    </svg>
  );
}
