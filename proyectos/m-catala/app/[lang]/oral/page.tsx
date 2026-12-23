import type { Metadata } from 'next';
import RequereixCompte from '@/components/RequereixCompte';
import OralPagina from '@/components/OralPagina';
import Oral from '@/components/OralLectura';
import { SEO } from '@/lib/seo';
import { esIdioma, t } from '@/lib/i18n';
import { BANC, nivellsActius, pais } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';
import { meta } from '@/lib/meta';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/oral', SEO.oral[l].titol, SEO.oral[l].text); }

/** Com és l'oral i els temes són públics; gravar-se i rebre la correcció demana compte. */
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).oralProva; const o = t(idioma).oral;
  return (
    <div className="contenedor py-6 sm:py-10">
      <h1>{d.titol}</h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{d.text}</p>
      <OralPagina idioma={idioma} />
      <section className="mt-12">
        <h2>{d.com}</h2>
        <ul className="mt-4 divide-y divide-linia border-y border-linia">
          {nivellsActius().map((n) => <li key={n} className="grid grid-cols-[56px_1fr] items-baseline gap-4 py-4"><span className="num text-[26px]">{n}</span><span className="max-w-[60ch] text-[16px] leading-relaxed">{d.format[n]}</span></li>)}
        </ul>
      </section>
      <section className="mt-12">
        <h2>{o.titol}</h2>
        <p className="mb-6 mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{o.text}</p>
        <RequereixCompte idioma={idioma} compacte={d.portaText(pais.provaDies)}><Oral idioma={idioma} lectures={BANC.oral.lectures} sons={BANC.oral.sons} /></RequereixCompte>
      </section>
    </div>
  );
}
