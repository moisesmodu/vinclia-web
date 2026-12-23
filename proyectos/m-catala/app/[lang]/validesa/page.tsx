import { SEO } from '@/lib/seo';
import FormValidesa from '@/components/FormValidesa';
import { esIdioma, t } from '@/lib/i18n';
import { BANC } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';
import type { Metadata } from 'next';
import { meta } from '@/lib/meta';
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/validesa', SEO.validesa[l].titol, SEO.validesa[l].text); }
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const ca = idioma === 'ca';
  return <div className="contenedor max-w-2xl py-8"><h1>{ca ? 'Prova de validesa de la correcció' : 'Prueba de validez de la corrección'}</h1><p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-secundari">{ca ? '20 candidats reals al C1 escriuen la mateixa redacció; l\'app i un professor la corregeixen per separat amb els mateixos criteris de l\'examen. Aprova no es llança si la nota de l\'app no coincideix amb la del professor en el 80 % dels casos dins d\'un criteri. No es guarda cap nom: només el codi.' : '20 candidatos reales al C1 escriben la misma redacción; la app y un profesor la corrigen por separado con los mismos criterios del examen. Aprova no se lanza si la nota de la app no coincide con la del profesor en el 80 % de los casos dentro de un criterio. No se guarda ningún nombre: solo el código.'}</p><div className="mt-4"><FormValidesa idioma={idioma} tasques={Object.values(BANC.tasques).filter((x) => x.nivell === 'C1')} /></div></div>;
}
