import type { Metadata } from 'next';
import { SEO } from '@/lib/seo';
import { esIdioma, t } from '@/lib/i18n';
import { BANC, nivellsActius } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';
import { meta } from '@/lib/meta';
import Fila from '@/components/Fila';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/escriure', SEO.escriure[l].titol, SEO.escriure[l].text); }
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).escriure;
  const tasques = Object.values(BANC.tasques);
  return (
    <div className="contenedor py-6 sm:py-10">
      <h1>{d.titol}</h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{d.text}</p>
      {nivellsActius().map((n) => { const ts = tasques.filter((x) => x.nivell === n); if (!ts.length) return null; return (
        <section key={n} className="mt-10">
          <h2>{n}</h2>
          <ul className="mt-3 divide-y divide-linia border-y border-linia">
            {ts.map((tk) => <li key={tk.id}><Fila href={`/${idioma}/escriure/${tk.id}`} titol={tk.titol} lang="ca" detall={`${d.tipusNom[tk.tipus] ?? tk.tipus}. ${tk.paraulesMin}–${tk.paraulesMax} ${d.paraules}, ${tk.minuts} min`} /></li>)}
          </ul>
        </section>); })}
    </div>
  );
}
