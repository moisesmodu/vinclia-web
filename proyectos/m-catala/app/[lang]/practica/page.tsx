import type { Metadata } from 'next';
import { SEO } from '@/lib/seo';
import { esIdioma, t } from '@/lib/i18n';
import { meta } from '@/lib/meta';
import { BANC } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';
import Fila from '@/components/Fila';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/practica', SEO.practica[l].titol, SEO.practica[l].text); }
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).practica;
  const tipus = ['repas', 'buits', 'transformacio', 'castellanismes', 'dictat', 'lexic'];
  const quants = (k: string) => BANC.items.filter((i) => i.tipus === k).length;
  return (
    <div className="contenedor py-6">
      <h1>{d.titol}</h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{d.intro}</p>
      <ul className="mt-6 divide-y divide-linia border-y border-linia">
        {tipus.map((k) => <li key={k}><Fila href={`/${idioma}/practica/${k}`} titol={d.tipus[k]} detall={d.tipusText?.[k]} extra={quants(k) ? d.exercicis(quants(k)) : undefined} /></li>)}
      </ul>
    </div>
  );
}
