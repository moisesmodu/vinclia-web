import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import RequereixCompte from '@/components/RequereixCompte';
import OralProva from '@/components/OralProva';
import { examens } from '@/lib/datos';
import { esIdioma, t } from '@/lib/i18n';
import { meta } from '@/lib/meta';
import { provesOrals } from '@/lib/oral-prova';
import type { Idioma } from '@/lib/tipos';

type P = { params: Promise<{ lang: string; id: string }> };
export const generateStaticParams = () => ['ca', 'es'].flatMap((lang) => provesOrals.map((p) => ({ lang, id: p.id })));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { lang, id } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, `/oral/prova/${id}`, provesOrals.find((p) => p.id === id)?.titol ?? t(l).oralProva.titol, t(l).oralProva.text, { noIndex: true }); }
export default async function Pagina({ params }: P) {
  const { lang, id } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma;
  const prova = provesOrals.find((p) => p.id === id); if (!prova) notFound();
  const area = examens[prova.nivell].arees.find((a) => a.id === 'oral');
  const minim = area?.minimPunts && area.puntsMax ? (100 * area.minimPunts) / area.puntsMax : examens[prova.nivell].parts.oral.minim ?? examens[prova.nivell].aptoGlobal ?? 60;
  return <RequereixCompte idioma={idioma}><div className="contenedor py-6"><OralProva idioma={idioma} prova={prova} minim={minim} /></div></RequereixCompte>;
}
