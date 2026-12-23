'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import BotonPlan from './BotonPlan';

type Pla = { id: string; importe: number; tipo: string; intervalo?: string; porMes?: number; destacado?: boolean; dies?: number };
const eur = (c: number, idioma: Idioma) => new Intl.NumberFormat(idioma === 'ca' ? 'ca-ES' : 'es-ES', { style: 'currency', currency: 'EUR' }).format(c / 100);

/** Preus: un sol preu gran; es tria com pagar amb un selector; a sota, què inclou cada cosa. */
export default function Preus({ idioma, planes, modeProva }: { idioma: Idioma; planes: Pla[]; modeProva: boolean }) {
  const d = t(idioma).preus; const n = t(idioma).nou;
  const [sel, setSel] = useState(planes.find((p) => p.destacado)?.id ?? planes[0].id);
  const [fallit, setFallit] = useState(false);
  // La pàgina és estàtica: els paràmetres (?pla= en tornar d'entrar o de Stripe, ?error=1) es llegeixen al navegador.
  useEffect(() => { const q = new URLSearchParams(location.search); const x = q.get('pla'); if (x && planes.some((p) => p.id === x)) setSel(x); setFallit(q.has('error')); }, [planes]);
  const p = planes.find((x) => x.id === sel)!;
  const sufix = p.tipo === 'unic' ? (idioma === 'ca' ? '3 mesos' : '3 meses') : p.intervalo === 'year' ? n.perAny : n.perMes;
  const detall = [p.porMes && p.id !== 'mensual' ? `≈ ${eur(p.porMes, idioma)} ${n.perMes}` : '', p.tipo === 'unic' ? n.senseRenovacio : d.plansText.mensual.replace('.', ''), d.ivaInclos].filter(Boolean).join('. ');
  return (
    <div>
      <h1>{d.titol}</h1>
      <p className="mt-2 max-w-[44ch] text-[17px] text-secundari">{n.unPreu} {d.premium[d.premium.length - 1]}.</p>
      {fallit ? <p className="mt-4 rounded-[8px] bg-vermell-tenue p-3 text-[16px] text-vermell" role="alert">{d.errorPagament}</p> : null}

      <div className="mt-8 grid grid-cols-3 gap-1 rounded-[8px] border border-linia bg-paper p-1" role="radiogroup" aria-label={n.triaPla}>
        {planes.map((x) => <button key={x.id} type="button" role="radio" aria-checked={sel === x.id} onClick={() => setSel(x.id)} className={`flex min-h-14 flex-col items-center justify-center rounded-[6px] px-2 py-2 text-[14px] leading-tight font-semibold transition-[background-color,color] duration-150 ${sel === x.id ? 'bg-tinta text-white' : 'text-secundari hover:bg-boli-tenue'}`}>{d.plans[x.id]}{x.destacado ? <span className="block text-[12px] font-normal opacity-80">{n.mesBarat}</span> : null}</button>)}
      </div>

      <div className="mt-6 flex items-baseline gap-2">
        <span className="num text-[56px] leading-none">{eur(p.importe, idioma)}</span>
        <span className="text-[17px] text-secundari">{sufix}</span>
      </div>
      <p className="mt-2 text-[15px] text-secundari">{detall}.</p>
      {p.tipo === 'unic' ? <p className="mt-1 text-[15px] text-secundari">{d.passiDies}</p> : null}
      <BotonPlan plan={p.id} idioma={idioma} texto={`${n.comenca} ${n.nomPla[p.id] ?? d.plans[p.id].toLowerCase()}`} destacado />
      <p className="mt-2 text-[14px] text-terciari">{modeProva ? d.modoPrueba : d.stripe}</p>
      <Link className="boton-text mt-2 text-[15px]" href={`/${idioma}/regal`}>{d.tensCodi}</Link>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <div><h2 className="text-[20px]">{d.premiumTitol}</h2><ul className="mt-3 space-y-2 text-[16px]">{d.premium.map((x) => <li key={x} className="flex gap-2"><span className="text-apte" aria-hidden="true">✓</span>{x}</li>)}</ul></div>
        <div><h2 className="text-[20px]">{d.gratisTitol}</h2><ul className="mt-3 space-y-2 text-[16px] text-secundari">{d.gratis.map((x) => <li key={x} className="flex gap-2"><span aria-hidden="true">·</span>{x}</li>)}</ul></div>
      </div>
      <div className="linia mt-10 pt-6 text-[15px] leading-relaxed text-secundari"><p>{d.avis}</p><p className="mt-2">{d.garantia}</p></div>
    </div>
  );
}
