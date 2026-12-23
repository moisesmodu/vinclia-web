import type { Metadata } from 'next';
import Link from 'next/link';
import { SEO } from '@/lib/seo';
import { meta } from '@/lib/meta';
import FormAlerta from '@/components/FormAlerta';
import Molles from '@/components/Molles';
import { esIdioma, t } from '@/lib/i18n';
import { convocatories, convocatoriesActualitzades, pais, preu } from '@/lib/datos';
import type { Convocatoria, Idioma } from '@/lib/tipos';

export const revalidate = 86400; // l'estat de cada inscripció es refà cada dia

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; return meta(l, '/convocatories', SEO.convocatories[l].titol, SEO.convocatories[l].text); }

const dia = (iso: string) => new Date(`${iso}T12:00:00`);
const DIA_MS = 86400000;

/** Calendari de proves: la data de l'examen a l'esquerra i, al costat, el que caduca abans: la inscripció. */
export default async function Pagina({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).convocatories;
  const loc = idioma === 'ca' ? 'ca-ES' : 'es-ES';
  const f = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => dia(iso).toLocaleDateString(loc, o);
  const avui = new Date().toISOString().slice(0, 10);
  const falten = (iso: string) => Math.round((dia(iso).getTime() - dia(avui).getTime()) / DIA_MS);
  const org = (id: string) => pais.organismes.find((o) => o.id === id)?.nom ?? id;
  const tancada = (c: Convocatoria) => !!c.inscripcio && c.inscripcio.fi < avui;
  const llista = convocatories.filter((c) => c.prova >= avui).sort((a, b) => Number(tancada(a)) - Number(tancada(b)) || (a.inscripcio?.inici ?? a.prova).localeCompare(b.inscripcio?.inici ?? b.prova) || a.prova.localeCompare(b.prova));
  const notaTaxa = llista.find((c) => c.organisme === 'dpl')?.taxaNota; // la mateixa per a tota la DPL: es diu un sol cop, a sota
  return (
    <div className="contenedor py-6">
      <Molles idioma={idioma} passos={[[d.titol, '/convocatories']]} />
      <h1>{d.titol}</h1>
      <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-secundari">{d.text}</p>
      <p className="mt-2 text-[14px] text-terciari">{d.revisat(f(convocatoriesActualitzades, { day: 'numeric', month: 'long', year: 'numeric' }))}</p>
      <ul className="mt-6 divide-y divide-linia border-y border-linia">
        {llista.map((c) => { const i = c.inscripcio; const fora = tancada(c); const oberta = !!i && !fora && i.inici <= avui; return (
          <li key={c.id} className="grid grid-cols-[64px_1fr] gap-x-4 py-5 sm:grid-cols-[84px_1fr]">
            <p className={fora ? 'text-terciari' : ''}><span className="sr-only">{d.prova}: </span><span className="num block text-[36px] leading-none sm:text-[44px]">{dia(c.prova).getDate()}</span><span className="mt-1 block text-[14px] text-secundari">{f(c.prova, { month: 'long' }).replace(/^(de |d’|d')/, '')}</span></p>
            <div className="min-w-0">
              <h2 className="text-[19px] leading-snug">{c.nom[idioma]}</h2>
              <p className="mt-0.5 text-[14px] text-terciari">{org(c.organisme)}{c.nivells ? ` · ${c.nivells.join(', ')}` : ''}{c.verificat ? '' : ` · ${d.dataPrevista}`}</p>
              {i ? <p className="mt-2 text-[16px]">{d.inscripcio}: <strong>{d.del(i.inici.slice(0, 7) === i.fi.slice(0, 7) ? String(dia(i.inici).getDate()) : f(i.inici), f(i.fi))}</strong>{i.estimada ? ` (${d.estimada})` : ''}. <span className={fora ? 'text-terciari' : oberta ? 'marcat font-semibold' : 'text-secundari'}>{fora ? d.jaTancada : oberta ? d.obertaAra(falten(i.fi)) : d.obre(falten(i.inici))}</span></p> : null}
              {c.taxa || (c.taxaNota && c.taxaNota !== notaTaxa) ? <p className="mt-1 text-[15px] text-secundari">{c.taxa ? `${d.taxa}: ${preu(Math.round(c.taxa * 100))}. ` : ''}{c.organisme === 'dpl' ? '' : c.taxaNota?.[idioma] ?? ''}</p> : null}
              <a className="mt-2 inline-flex min-h-11 items-center text-[15px] underline" href={c.url} target="_blank" rel="noopener">{d.web}<span className="sr-only">: {c.nom[idioma]}</span></a>
            </div>
          </li>); })}
      </ul>
      {notaTaxa ? <p className="mt-4 max-w-[60ch] text-[15px] leading-relaxed text-secundari">DPL: {notaTaxa[idioma]}</p> : null}
      <p className="mt-5"><Link className="boton-text" href={`/${idioma}/guia/inscripcio-dpl-catala-gener-2027`}>{d.guia}</Link></p>
      <div className="mt-8"><FormAlerta idioma={idioma} /></div>
    </div>
  );
}
