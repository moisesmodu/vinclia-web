import Link from 'next/link';
import type { Idioma } from '@/lib/tipos';
import { jsonLd, molles } from '@/lib/seo';

/** Ruta de molles visible, amb les mateixes dades estructurades que llegeixen els cercadors. */
export default function Molles({ idioma, passos, dades = true }: { idioma: Idioma; passos: [string, string][]; dades?: boolean }) {
  const pares = passos.slice(0, -1);
  return (
    <>
      {dades ? <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ '@context': 'https://schema.org', ...molles(idioma, passos) })} /> : null}
      <nav aria-label={idioma === 'ca' ? 'Ets aquí' : 'Estás aquí'} className="mb-3 flex flex-wrap items-center gap-x-1 text-[14px] text-secundari">
        <Link className="inline-flex min-h-8 items-center text-secundari no-underline hover:text-tinta hover:underline" href={`/${idioma}`}>{idioma === 'ca' ? 'Inici' : 'Inicio'}</Link>
        {pares.map(([nom, cami]) => <span key={cami} className="flex items-center gap-1"><span aria-hidden="true">/</span><Link className="inline-flex min-h-8 items-center text-secundari no-underline hover:text-tinta hover:underline" href={`/${idioma}${cami}`}>{nom}</Link></span>)}
      </nav>
    </>
  );
}
