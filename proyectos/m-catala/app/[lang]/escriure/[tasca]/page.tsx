import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import RequereixCompte from '@/components/RequereixCompte';
import Editor from '@/components/Editor';
import Molles from '@/components/Molles';
import { esIdioma, t } from '@/lib/i18n';
import { meta } from '@/lib/meta';
import { BANC, guiaExamen, pais, tasca as tascaDe } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';

type P = { params: Promise<{ lang: string; tasca: string }> };
export const generateStaticParams = () => ['ca', 'es'].flatMap((lang) => Object.keys(BANC.tasques).map((tasca) => ({ lang, tasca })));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, tasca } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; const tk = tascaDe(tasca); if (!tk) return {};
  const tipus = t(l).escriure.tipusNom[tk.tipus] ?? tk.tipus;
  return meta(l, `/escriure/${tasca}`, l === 'ca' ? `${tk.titol} (${tk.nivell})` : `Redacción ${tk.nivell}: ${tk.titol}`, l === 'ca'
    ? `«${tk.titol}»: ${tipus.toLowerCase()} de ${tk.nivell} de ${tk.paraulesMin} a ${tk.paraulesMax} paraules en ${tk.minuts} minuts. Escriu-la i rep la nota per criteris.`
    : `«${tk.titol}»: ${tipus.toLowerCase()} de ${tk.nivell} de ${tk.paraulesMin} a ${tk.paraulesMax} palabras en ${tk.minuts} minutos. Escríbela y recibe la nota por criterios.`);
}

/** L'enunciat i les fonts són públics (els llegeix qui vulgui i els cercadors); escriure i rebre la nota demana compte. */
export default async function Pagina({ params }: P) {
  const { lang, tasca } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const tk = tascaDe(tasca); if (!tk) notFound();
  const d = t(idioma).escriure; const ca = idioma === 'ca';
  const altres = Object.values(BANC.tasques).filter((x) => x.nivell === tk.nivell && x.id !== tk.id).slice(0, 4);
  return (
    <div className="contenedor-portada py-6 sm:py-8">
      <Molles idioma={idioma} passos={[[d.titol, '/escriure'], [tk.titol, `/escriure/${tk.id}`]]} />
      <h1 className="max-w-[24ch] sm:text-[38px]" lang="ca">{tk.titol}</h1>
      <p className="mt-3 text-[15px] text-secundari">{tk.nivell}. {d.tipusNom[tk.tipus] ?? tk.tipus}, {tk.paraulesMin}–{tk.paraulesMax} {d.paraules}, {tk.minuts} min</p>
      <div className="mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
        <section aria-labelledby="consigna">
          <h2 id="consigna" className="text-[22px]">{d.consigna}</h2>
          <p className="mt-3 text-[17px] leading-relaxed" lang="ca">{tk.enunciat}</p>
          {tk.fonts?.length ? <div className="mt-6"><h2 className="text-[22px]">{d.fonts}</h2><div className="mt-3 divide-y divide-linia border-y border-linia" lang="ca">{tk.fonts.map((f, i) => <details key={i} open={i === 0} className="group"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">{f.titol}<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-boli transition-transform duration-150 group-open:rotate-45"><path d="M12 5v14 M5 12h14" /></svg></summary><p className="pb-4 text-[16px] leading-relaxed">{f.text}</p></details>)}</div></div> : null}
          <p className="mt-6 text-[15px] text-secundari"><strong className="text-tinta">{d.consells}:</strong> {Object.values(d.criteris).join(', ').toLowerCase()}.</p>
        </section>
        <section className="mt-8 lg:sticky lg:top-20 lg:mt-0" aria-label={d.teu}>
          <RequereixCompte idioma={idioma} compacte={d.portaText(pais.provaDies)}><Editor idioma={idioma} tasca={{ ...tk, guia: { ca: '' } }} senseEnunciat /></RequereixCompte>
        </section>
      </div>
      <section className="mt-14">
        <h2>{ca ? `Més redaccions de ${tk.nivell}` : `Más redacciones de ${tk.nivell}`}</h2>
        <ul className="mt-3 divide-y divide-linia border-y border-linia">{altres.map((x) => <li key={x.id}><Link className="flex min-h-12 items-center py-2.5 font-semibold no-underline hover:text-boli" href={`/${idioma}/escriure/${x.id}`} lang="ca">{x.titol}</Link></li>)}</ul>
        <Link className="boton-text mt-3" href={`/${idioma}${guiaExamen(tk.nivell)}`}>{ca ? `Com és l'examen de ${tk.nivell}` : `Cómo es el examen de ${tk.nivell}`}</Link>
      </section>
    </div>
  );
}
