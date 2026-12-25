import { Fragment } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { esIdioma, t } from '@/lib/i18n';
import { BANC, guiaActualitzada, marca, paginaSeo, urlBase } from '@/lib/datos';
import type { Idioma } from '@/lib/tipos';
import { md } from '@/lib/md';
import { meta } from '@/lib/meta';
import { jsonLd, molles } from '@/lib/seo';
import Molles from '@/components/Molles';
import TestGuia from '@/components/TestGuia';
import VideoGuia from '@/components/VideoGuia';
import { videoDeGuia } from '@/lib/videos';

type P = { params: Promise<{ lang: string; slug: string }> };
export const generateStaticParams = () => ['ca', 'es'].flatMap((lang) => BANC.seo.map((p) => ({ lang, slug: p.slug })));
export const dynamicParams = false;
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, slug } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; const p = paginaSeo(slug); if (!p) return {};
  return { ...meta(l, `/guia/${slug}`, p.titol[l], p.descripcio[l], { article: { modificat: guiaActualitzada(p) } }), keywords: p.paraulesClau[l] };
}

const ancora = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f·]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default async function Pagina({ params }: P) {
  const { lang, slug } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const p = paginaSeo(slug); if (!p) notFound();
  const ca = idioma === 'ca'; const base = urlBase(); const url = `${base}/${idioma}/guia/${slug}`;
  const faq = p.faq?.[idioma] ?? []; const seccions = p.seccions[idioma]; const modificat = guiaActualitzada(p); const video = videoDeGuia(slug, idioma); const test = p.test ?? []; const titolTest = ca ? `Test: ${test.length} frases amb la solució explicada` : `Test: ${test.length} frases con la solución explicada`;
  const passos: [string, string][] = [[t(idioma).pie.guies, '/guia'], [p.titol[idioma], `/guia/${slug}`]];
  const dades = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', '@id': `${url}#article`, headline: p.titol[idioma], description: p.descripcio[idioma], inLanguage: idioma, dateModified: modificat, mainEntityOfPage: url, image: `${base}/og/aprova-${idioma}.png`, author: { '@type': 'Organization', name: marca.nombre, url: base }, publisher: { '@type': 'Organization', '@id': `${base}/#org`, name: marca.nombre, logo: { '@type': 'ImageObject', url: `${base}/icons/icon-512.png` } } },
    molles(idioma, passos),
    ...(video ? [{ '@type': 'VideoObject', '@id': `${url}#video`, name: video.titol, description: video.descripcio, thumbnailUrl: `${base}/video/${video.fitxer}.jpg`, contentUrl: `${base}/video/${video.fitxer}.mp4`, uploadDate: `${video.data}T09:00:00+01:00`, duration: `PT${video.segons}S`, inLanguage: video.idioma, transcript: video.transcripcio, width: 720, height: 1280, publisher: { '@id': `${base}/#org` } }] : []),
    ...(faq.length ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.p, acceptedAnswer: { '@type': 'Answer', text: f.r } })) }] : []),
  ] };
  // Primer les del mateix nivell i tipus, després les del mateix nivell, després les del mateix tipus.
  const pes = (x: typeof p) => (x.nivell === p.nivell && p.nivell !== 'tots' ? 2 : 0) + (x.tipus === p.tipus ? 1 : 0);
  const relacionades = BANC.seo.filter((x) => x.slug !== slug && pes(x) > 0).sort((a, b) => pes(b) - pes(a)).slice(0, 6);
  return (
    <article className="contenedor py-6 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(dades)} />
      <Molles idioma={idioma} passos={passos} dades={false} />
      <h1>{p.titol[idioma]}</h1>
      <p className="mt-4 text-[19px] leading-relaxed text-secundari">{p.descripcio[idioma]}</p>
      <p className="mt-3 text-[14px] text-secundari">{ca ? 'Actualitzat el' : 'Actualizado el'} <time dateTime={modificat}>{new Intl.DateTimeFormat(ca ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${modificat}T12:00:00`))}</time></p>
      {seccions.length > 2 ? (
        <nav className="mt-6 border-y border-linia py-4" aria-label={ca ? 'En aquesta guia' : 'En esta guía'}>
          <p className="font-semibold">{ca ? 'En aquesta guia' : 'En esta guía'}</p>
          <ol className="mt-1 text-[16px]">
            {seccions.map((s) => <li key={s.h2}><a className="inline-flex min-h-9 items-center py-1 text-secundari no-underline hover:text-boli hover:underline" href={`#${ancora(s.h2)}`}>{s.h2}</a></li>)}
            {test.length ? <li><a className="inline-flex min-h-9 items-center py-1 font-semibold text-boli" href="#test">{titolTest}</a></li> : null}
            {faq.length ? <li><a className="inline-flex min-h-9 items-center py-1 text-secundari no-underline hover:text-boli hover:underline" href="#preguntes">{ca ? 'Preguntes freqüents' : 'Preguntas frecuentes'}</a></li> : null}
          </ol>
        </nav>
      ) : null}
      <div className="prosa">
        {seccions.map((s, i) => <Fragment key={s.h2}><section><h2 id={ancora(s.h2)} className="scroll-mt-20">{s.h2}</h2><div dangerouslySetInnerHTML={{ __html: md(s.text) }} /></section>{i === 0 && video ? <VideoGuia idioma={idioma} video={video} /> : null}</Fragment>)}
        {test.length ? <section><h2 id="test" className="scroll-mt-20">{titolTest}</h2><TestGuia idioma={idioma} preguntes={test} /></section> : null}
        {faq.length ? <section><h2 id="preguntes" className="scroll-mt-20">{ca ? 'Preguntes freqüents' : 'Preguntas frecuentes'}</h2><div className="divide-y divide-linia border-y border-linia">{faq.map((f) => <details key={f.p} className="group"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">{f.p}<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-boli transition-transform duration-150 group-open:rotate-45"><path d="M12 5v14 M5 12h14" /></svg></summary><div className="pb-2" dangerouslySetInnerHTML={{ __html: md(f.r) }} /></details>)}</div></section> : null}
      </div>
      <div className="regla my-10"><p className="text-[18px] font-semibold">{p.cta?.[idioma]}</p><p className="mt-1 text-[15px] text-secundari">{t(idioma).hero.ctaSub}</p><Link href={`/${idioma}/comencar`} className="boton-primari mt-4">{t(idioma).hero.cta}</Link></div>
      {relacionades.length ? <section><h2>{ca ? 'Guies relacionades' : 'Guías relacionadas'}</h2><ul className="mt-3 divide-y divide-linia border-y border-linia">{relacionades.map((r) => <li key={r.slug}><Link className="flex min-h-12 items-center py-2.5 font-semibold no-underline hover:text-boli" href={`/${idioma}/guia/${r.slug}`}>{r.titol[idioma]}</Link></li>)}</ul></section> : null}
      <p className="mt-6 text-[14px] text-terciari">{ca ? 'Aprova no és cap administració pública. Abans d\'inscriure\'t, comprova les dates i les taxes a la convocatòria oficial.' : 'Aprova no es ninguna administración pública. Antes de inscribirte, comprueba las fechas y las tasas en la convocatoria oficial.'}</p>
    </article>
  );
}
