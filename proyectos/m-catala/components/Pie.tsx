'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import marca from '@/config/marca.json';
import Logo from './Logo';

export default function Pie({ idioma, examens, email = 'hola@numimates.com' }: { idioma: Idioma; examens: { nivell: string; cami: string }[]; email?: string }) {
  const d = t(idioma);
  const ruta = usePathname() || '';
  const inici = /^\/(ca|es)\/?$/.test(ruta); // la portada acaba amb una banda blava: el peu va enganxat
  const app = /\/(avui|diagnostic|practica\/|simulacre\/|escriure\/|oral|pla|mapa|compte)/.test(ruta);
  const l = (s: string) => `/${idioma}${s}`;
  const cl = 'inline-flex min-h-8 items-center py-0.5 text-secundari no-underline hover:text-tinta hover:underline';
  if (app) return (
    <footer className="linia mt-12">
      <div className="contenedor-portada flex flex-wrap items-center gap-x-4 gap-y-1 py-4 text-[13px] text-secundari">
        <span>© {new Date().getFullYear()} {marca.nombre}</span>
        <Link className="inline-flex min-h-8 items-center no-underline hover:underline" href={l('/legal/privadesa')}>{d.pie.privadesa}</Link>
        <Link className="inline-flex min-h-8 items-center no-underline hover:underline" href={l('/legal/condicions')}>{d.pie.condicions}</Link>
        <Link className="inline-flex min-h-8 items-center no-underline hover:underline" href={l('/contacte')}>{d.pie.contacte}</Link>
      </div>
    </footer>
  );
  return (
    <footer className={`linia ${inici ? 'mt-0' : 'mt-20'}`}>
      <div className="contenedor-portada grid grid-cols-2 gap-x-6 gap-y-8 py-10 text-[15px] sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="col-span-2 max-w-xs sm:col-span-1">
          <Logo alto={26} />
          <p className="mt-3 leading-relaxed text-secundari">{d.pie.ia}</p>
          <p className="mt-4 text-[13px] font-semibold text-boli">{marca.sello[idioma]}</p>
        </div>
        <ul className="space-y-0.5">
          {examens.map((e) => <li key={e.nivell}><Link className={cl} href={l(e.cami)}>{idioma === 'ca' ? `Examen ${e.nivell} de català 2027` : `Examen ${e.nivell} de catalán 2027`}</Link></li>)}
          <li><Link className={cl} href={l('/convocatories')}>{d.nav.convocatories}</Link></li>
          <li><Link className={cl} href={l('/guia')}>{d.pie.guies}</Link></li>
          <li><Link className={cl} href={l('/preus')}>{d.nav.preus}</Link></li>
        </ul>
        <ul className="space-y-0.5">
          <li><Link className={cl} href={l('/legal/avis-legal')}>{d.pie.avis}</Link></li>
          <li><Link className={cl} href={l('/legal/privadesa')}>{d.pie.privadesa}</Link></li>
          <li><Link className={cl} href={l('/legal/galetes')}>{d.pie.galetes}</Link></li>
          <li><Link className={cl} href={l('/legal/condicions')}>{d.pie.condicions}</Link></li>
          <li><Link className={cl} href={l('/contacte')}>{d.pie.contacte}</Link></li>
          <li><Link className={cl} href={l('/validesa')}>{d.pie.validesa}</Link></li>
          <li className="break-words pt-2 text-[13px] text-terciari">© {new Date().getFullYear()} {marca.nombre}<br />{email}</li>
          <li className="text-[13px] text-terciari">
            {idioma === 'ca' ? 'Fet per ' : 'Hecho por '}
            <a className="text-terciari underline hover:text-tinta" href={idioma === 'ca' ? 'https://vinclia.tech/' : 'https://vinclia.tech/es'}>Vinclia</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
