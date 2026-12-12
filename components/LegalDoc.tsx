/** Página legal: secciones con título y párrafos o listas. El texto es fijo y nuestro, por eso admite HTML. */
export type LegalSection = readonly [string, string | readonly string[]];

export function LegalDoc({ title, updated, intro, sections }: { title: string; updated: string; intro?: string; sections: readonly LegalSection[] }) {
  return (
    <div className="wrap legal">
      <section className="hello"><h1>{title}</h1><p>{updated}</p></section>
      <section className="section">
        {intro && <p dangerouslySetInnerHTML={{ __html: intro }} />}
        {sections.map(([h, body]) => (
          <div key={h}><h2>{h}</h2>
            {typeof body === "string"
              ? body.startsWith("<div") ? <div dangerouslySetInnerHTML={{ __html: body }} /> : <p dangerouslySetInnerHTML={{ __html: body }} />
              : <ul>{body.map((li) => <li key={li} dangerouslySetInnerHTML={{ __html: li }} />)}</ul>}
          </div>
        ))}
      </section>
    </div>
  );
}

/** Dato que falta poner (titular, NIF…): se ve a propósito hasta que se rellene. */
export const RF = (what: string) => `<mark class="rf">[RELLENAR: ${what}]</mark>`;
