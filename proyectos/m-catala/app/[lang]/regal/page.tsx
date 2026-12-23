import type { Metadata } from 'next';
import FormRegal from '@/components/FormRegal';
import { esIdioma, t } from '@/lib/i18n';
import { meta } from '@/lib/meta';
import type { Idioma } from '@/lib/tipos';

type P = { params: Promise<{ lang: string }> };
const llengua = async ({ params }: P) => { const { lang } = await params; return (esIdioma(lang) ? lang : 'ca') as Idioma; };
export async function generateMetadata(p: P): Promise<Metadata> { const l = await llengua(p); return meta(l, '/regal', t(l).regal.titol, t(l).regal.text, { noIndex: true }); }
export default async function Pagina(p: P) {
  const idioma = await llengua(p); const d = t(idioma).regal;
  return <div className="contenedor max-w-md py-10"><h1>{d.titol}</h1><p className="mt-3 text-[17px] leading-relaxed text-secundari">{d.text}</p><FormRegal idioma={idioma} /></div>;
}
