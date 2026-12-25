import Link from 'next/link';
import type { Metadata } from 'next';
import { SEO } from '@/lib/seo';
import { meta } from '@/lib/meta';
import { esIdioma } from '@/lib/i18n';
import { BANC } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';

const GRUPS: [string, Record<Idioma, string>][] = [
  ['examen', { ca: 'Els exàmens', es: 'Los exámenes' }],
  ['calendari', { ca: 'Calendari i inscripció', es: 'Calendario e inscripción' }],
  ['cos', { ca: 'Quin nivell demana cada cos', es: 'Qué nivel pide cada cuerpo' }],
  ['guia', { ca: 'Preparar l\'examen', es: 'Preparar el examen' }],
  ['dubte', { ca: 'Dubtes de català, amb test', es: 'Dudas de catalán, con test' }],
];
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/guia', SEO.guia[l].titol, SEO.guia[l].text); }
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma;
  return (
    <div className="contenedor-portada py-6 sm:py-10">
      <h1>{SEO.guia[idioma].titol}</h1>
      <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed text-secundari">{SEO.guia[idioma].text}</p>
      {GRUPS.map(([g, nom]) => { const ps = BANC.seo.filter((p) => p.tipus === g); if (!ps.length) return null; return (
        <section key={g} className="mt-10 lg:grid lg:grid-cols-[260px_1fr] lg:gap-10">
          <h2 className="text-[22px]">{nom[idioma]}</h2>
          <ul className="mt-3 divide-y divide-linia border-y border-linia lg:mt-0">
            {ps.map((p) => <li key={p.slug}><Link href={`/${idioma}/guia/${p.slug}`} className="group block py-4 no-underline"><span className="block text-[18px] font-bold leading-snug group-hover:text-boli">{p.titol[idioma]}</span><span className="mt-1 block max-w-[68ch] text-[15px] leading-relaxed text-secundari">{p.descripcio[idioma]}</span></Link></li>)}
          </ul>
        </section>); })}
    </div>
  );
}
