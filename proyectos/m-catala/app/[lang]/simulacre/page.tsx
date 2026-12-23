import type { Metadata } from 'next';
import { SEO } from '@/lib/seo';
import { esIdioma, t } from '@/lib/i18n';
import { BANC, examens, nivellsActius } from '@/lib/datos';
import { requisitsApte } from '@/lib/apte';
import { meta } from '@/lib/meta';
import type { Idioma, Simulacre } from '@/lib/tipos';
import Fila from '@/components/Fila';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/simulacre', SEO.simulacre[l].titol, SEO.simulacre[l].text); }

/** Llista de models: per nivell, les àrees de la part escrita amb el temps i el pes oficials, i què cal per ser apte. */
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).simulacre;
  const temes = (s: Simulacre) => [s.arees.escrit?.tasca, ...(s.arees.escrit?.tasques ?? [])].filter((x): x is string => !!x).map((id) => BANC.tasques[id]?.titol).filter(Boolean).join(' · ');
  return (
    <div className="contenedor py-6">
      <h1>{d.titol}</h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{d.text}</p>
      <p className="mt-2 max-w-[56ch] text-[15px]">{t(idioma).nou.nomesEscrita}</p>
      {nivellsActius().map((n) => { const e = examens[n]; const arees = e.arees.filter((a) => a.id !== 'oral'); const minuts = arees.reduce((s, a) => s + a.minuts, 0); return (
        <section key={n} className="mt-10">
          <h2 className="text-[24px]">{e.nom[idioma]}</h2>
          <table className="mt-3 w-full text-left text-[15px]">
            <thead className="sr-only"><tr><th>{d.area}</th><th>{d.tempsCol}</th><th>{d.pes}</th></tr></thead>
            <tbody>{arees.map((a) => <tr key={a.id} className="border-t border-linia"><th scope="row" className="py-2 pr-3 font-normal">{a.nom[idioma].replace(/^Àrea \d · |^Área \d · /, '')}</th><td className="tab whitespace-nowrap py-2 pr-4 text-right text-secundari">{a.minuts} min</td><td className="tab w-14 whitespace-nowrap py-2 text-right font-semibold">{a.pes} %</td></tr>)}</tbody>
            <tfoot><tr className="border-t border-linia-forta"><th scope="row" className="py-2 pr-3 font-semibold">{d.total}</th><td className="tab whitespace-nowrap py-2 pr-4 text-right font-semibold">{Math.floor(minuts / 60)} h{minuts % 60 ? ` ${minuts % 60} min` : ''}</td><td /></tr></tfoot>
          </table>
          <p className="mt-2 text-[14px] text-secundari">{d.perApte(requisitsApte(e, idioma))}</p>
          <ul className="mt-4 divide-y divide-linia border-y border-linia">
            {BANC.simulacres.filter((s) => s.nivell === n).map((s, i) => <li key={s.id}><Fila href={`/${idioma}/simulacre/${s.id}`} titol={d.model(i + 1)} detall={temes(s)} extra={`${s.arees.us?.items.length ?? 0} ítems`} /></li>)}
          </ul>
        </section>); })}
    </div>
  );
}
