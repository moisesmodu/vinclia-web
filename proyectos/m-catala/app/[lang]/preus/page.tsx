import { SEO } from '@/lib/seo';
import type { Metadata } from 'next';
import { meta } from '@/lib/meta';
import Preus from '@/components/Preus';
import { esIdioma, t } from '@/lib/i18n';
import { pais } from '@/lib/datos';
import { esModoPrueba, modoPago } from '@/lib/pagos';
import type { Idioma } from '@/lib/tipos';
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/preus', SEO.preus[l].titol, SEO.preus[l].text); }
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma;
  return <div className="contenedor py-8"><Preus idioma={idioma} planes={pais.planes.filter((p) => p.activo)} modeProva={modoPago() !== 'stripe' || esModoPrueba()} /></div>;
}
