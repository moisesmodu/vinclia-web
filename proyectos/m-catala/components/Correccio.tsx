'use client';
import { useMemo } from 'react';
import type { Idioma, Regla } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import type { ResultatCorreccio } from '@/lib/correccio';

/** Resultat de la correcció per criteris: nota en l'escala de l'examen, 4 criteris, 3 errors prioritaris amb la forma normativa i
 *  la regla, «possibles errors» quan la IA dubta i el text amb els errors marcats. */
export default function Correccio({ idioma, r, text, regles, onReescriure }: { idioma: Idioma; r: ResultatCorreccio; text: string; regles?: Record<string, Regla>; onReescriure?: () => void }) {
  const d = t(idioma).escriure;
  const marcat = useMemo(() => {
    const parts: { t: string; e?: ResultatCorreccio['errors'][number]; p?: boolean }[] = [];
    const marques = [...r.errors.map((e) => ({ ...e, tipus: 'e' as const })), ...r.possibles.filter((p) => p.offset !== undefined).map((p) => ({ offset: p.offset!, length: p.fragment.length, tipus: 'p' as const, fragment: p.fragment, forma: '', regla: '', missatge: { ca: p.dubte, es: p.dubte }, segur: false, origen: 'llm' as const }))].sort((a, b) => a.offset - b.offset);
    let pos = 0;
    for (const m of marques) { if (m.offset < pos) continue; parts.push({ t: text.slice(pos, m.offset) }); parts.push({ t: text.slice(m.offset, m.offset + m.length), e: m.tipus === 'e' ? m : undefined, p: m.tipus === 'p' }); pos = m.offset + m.length; }
    parts.push({ t: text.slice(pos) });
    return parts;
  }, [r, text]);
  const minim = r.nota?.minim ?? 60;
  const num = (x: number) => String(x).replace('.', ',');
  const topall = r.avisos.some((a) => a.sostre !== undefined);
  return (
    <div className="grid gap-6">
      <div aria-live="polite">
        {r.nota ? <>
          <p className="text-[15px] text-secundari">{d.nota}</p>
          <p className="num text-[56px] leading-none">{num(r.nota.punts)}<span className="text-[26px] text-terciari">/{r.nota.max}</span></p>
          <p className={`mt-2 text-[15px] font-semibold ${r.nota.percent >= minim ? 'text-apte' : 'text-vermell'}`}>{r.nota.percent >= minim ? t(idioma).simulacre.apte : t(idioma).simulacre.noApte}<span className="font-normal text-terciari"> · {d.minimPunts(num((minim * r.nota.max) / 100))}</span></p>
        </> : <><h2>{d.senseNota}</h2><p className="mt-2 text-[16px] text-secundari">{d.senseNotaText}</p></>}
        {r.avisos.length ? <div className="mt-4 rounded-[8px] bg-marcador-tenue p-4 text-[16px]">{r.avisos.map((a) => <p key={a.tipus} className="font-semibold">{d.avis[a.tipus](a.dada ?? 0)}</p>)}{r.temaMotiu ? <p className="mt-1">{r.temaMotiu}</p> : null}{topall && r.nota ? <p className="mt-1 text-secundari">{d.avisSostre}</p> : null}</div> : null}
      </div>
      {r.resum ? <p className="text-[17px] leading-relaxed">{r.resum}</p> : null}
      {!r.ltOk ? <p className="mb-4 rounded-[8px] bg-marcador-tenue px-3 py-2 text-[14px]">{t(idioma).nou.senseLT}</p> : null}
      {r.criteris ? <div className="grid gap-4">
        {Object.entries(r.criteris).map(([k, c]) => <div key={k}><div className="flex items-baseline justify-between text-[15px]"><span className="font-semibold">{d.criteris[k]}</span><span className="num">{c.nota}<span className="text-terciari">/10</span></span></div><div className="barra mt-1.5"><span style={{ width: `${c.nota * 10}%`, background: c.nota * 10 < minim ? '#E03A2F' : '#138A5C' }} /></div>{c.comentari ? <p className="mt-1 text-[14px] text-secundari">{c.comentari}</p> : null}</div>)}
      </div> : null}
      {r.parts.length ? <div><p className="font-semibold">{d.parts}</p><ul className="mt-2 divide-y divide-linia border-y border-linia text-[15px]">{r.parts.map((p, i) => <li key={i} className="flex items-baseline justify-between gap-4 py-2"><span>{p.part}</span><span className={`shrink-0 font-semibold ${p.complerta ? 'text-apte' : 'text-vermell'}`}>{p.complerta ? d.hiEs : d.falta}</span></li>)}</ul></div> : null}
      {r.prioritaris.length ? (
        <div className="regla">
          <p className="font-semibold">{d.errorsPrioritaris}</p>
          <ol className="mt-3 space-y-3 text-[15px]">{r.prioritaris.map((e, i) => { const reg = regles?.[e.regla ?? '']; return <li key={i} className="grid grid-cols-[20px_1fr] gap-2"><span className="num text-boli">{i + 1}</span><div><span className="text-vermell line-through decoration-2">{e.fragment}</span> → <strong className="text-apte">{e.forma}</strong><p className="mt-1 text-secundari">{e.explicacio}</p>{reg ? <a className="text-[13px] underline" href={reg.font.url} target="_blank" rel="noopener noreferrer">{reg.titol.ca} · {reg.font.nom}</a> : null}</div></li>; })}</ol>
          {onReescriure ? <button type="button" className="boton-sec mt-4 w-full bg-paper" onClick={onReescriure}>{d.reescriu}</button> : null}
        </div>
      ) : null}
      {r.possibles.length ? <div><p className="font-semibold">{d.possibles}</p><ul className="mt-2 space-y-1 text-[15px]">{r.possibles.map((p, i) => <li key={i}><span className="rounded bg-boli-tenue px-1">{p.fragment}</span> <span className="text-secundari">{p.dubte}</span></li>)}</ul></div> : null}
      <div className="full"><p className="full-cap">{t(idioma).nou.toqueixParaula}</p><p className="mt-3 text-[16px] leading-relaxed whitespace-pre-wrap">{marcat.map((p, i) => p.e ? <span key={i} className="rounded bg-vermell-tenue text-vermell underline decoration-vermell decoration-2 underline-offset-2" title={`${p.e.forma}`} tabIndex={0}>{p.t}</span> : p.p ? <span key={i} className="rounded bg-boli-tenue" title="?">{p.t}</span> : <span key={i}>{p.t}</span>)}</p>{r.reescriptura ? <div className="linia mt-4 pt-3 text-[15px]"><p className="font-semibold">{d.reescriptura}</p><p className="mt-1 text-apte" lang="ca">{r.reescriptura}</p></div> : null}</div>
    </div>
  );
}
