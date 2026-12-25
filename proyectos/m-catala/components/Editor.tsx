'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Idioma, Tasca } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import { useEstat } from '@/lib/estat';
import type { ResultatCorreccio } from '@/lib/correccio';
import { useRegles } from '@/lib/client/regles';
import Correccio from './Correccio';

export function Temporitzador({ segons, onFi }: { segons: number; onFi?: () => void }) {
  // Es compta contra l'hora real: amb la pestanya en segon pla els intervals s'alenteixen i el rellotge aniria tard.
  const [resta, setResta] = useState(segons);
  const fi = useRef(onFi); fi.current = onFi;
  useEffect(() => {
    const final = Date.now() + segons * 1000;
    const id = setInterval(() => { const r = Math.max(0, Math.round((final - Date.now()) / 1000)); setResta(r); if (!r) { clearInterval(id); fi.current?.(); } }, 1000);
    return () => clearInterval(id);
  }, [segons]);
  const m = Math.floor(resta / 60), s = resta % 60;
  return <span className={`num text-[18px] ${resta < 120 ? 'text-vermell' : ''}`}>{m}:{String(s).padStart(2, '0')}</span>;
}

/** Editor d'expressió escrita amb cronòmetre i límit de paraules; correcció per criteris en menys de 60 segons. */
export default function Editor({ idioma, tasca, context, onCorregit, senseQuota, senseEnunciat, tancar, onEnviant }: { idioma: Idioma; tasca: Tasca; context?: 'simulacre'; onCorregit?: (r: ResultatCorreccio, text: string) => void; senseQuota?: boolean; senseEnunciat?: boolean; /** Simulacre: s'ha acabat el temps; es lliura el que hi hagi escrit. */ tancar?: boolean; onEnviant?: (x: boolean) => void }) {
  const d = t(idioma).escriure;
  const [estat, actualitzar] = useEstat();
  const regles = useRegles();
  const [text, setText] = useState('');
  const [enviant, setEnviant] = useState(false);
  const [res, setRes] = useState<ResultatCorreccio | null>(null);
  const [err, setErr] = useState('');
  const [quota, setQuota] = useState<{ premium: boolean; correccions: number; limit: number } | null>(null);
  const [fontsObertes, setFontsObertes] = useState(false);
  const paraules = text.trim().split(/\s+/).filter(Boolean).length;

  // Esborrany: si es tanca la pestanya, el text no es perd. Dins d'un simulacre no es guarda (seria començar amb avantatge).
  const clau = context ? null : `aprova-esborrany-${tasca.id}`;
  useEffect(() => { if (!clau) return; try { const x = localStorage.getItem(clau); if (x) setText((a) => a || x); } catch {} }, [clau]);
  useEffect(() => { if (!clau || !text) return; const id = setTimeout(() => { try { localStorage.setItem(clau, text); } catch {} }, 600); return () => clearTimeout(id); }, [clau, text]);
  const escriure = (v: string) => { setText(v); if (!v && clau) try { localStorage.removeItem(clau); } catch {} };

  useEffect(() => { fetch('/api/us').then((r) => r.json()).then((j) => setQuota({ premium: !!j.premium, correccions: j.us?.correccions ?? 0, limit: j.limits?.correccionsMes ?? 0 })).catch(() => {}); }, []);
  const esgotada = !senseQuota && quota && !quota.premium && quota.correccions >= quota.limit;

  const enviar = async () => {
    setEnviant(true); setErr(''); onEnviant?.(true);
    try {
      const r = await fetch('/api/corregir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, nivell: tasca.nivell, tascaId: tasca.id, idiomaExpl: estat?.perfil?.idiomaExpl ?? idioma, context }), signal: AbortSignal.timeout(90_000) });
      if (r.status === 402) { setErr(d.quotaEsgotada); setEnviant(false); onEnviant?.(false); return; }
      const j = (await r.json()) as ResultatCorreccio & { error?: string };
      if (j.error) { setErr(t(idioma).comu.error); setEnviant(false); onEnviant?.(false); return; }
      setRes(j);
      const nota = j.nota;
      if (nota && clau) try { localStorage.removeItem(clau); } catch {}
      if (nota) actualitzar((e) => ({ ...e, correccions: [...e.correccions.slice(-100), { data: new Date().toISOString(), tascaId: tasca.id, percent: nota.percent }], quotes: { ...e.quotes, correccions: e.quotes.correccions + (context ? 0 : 1) } }));
      onCorregit?.(j, text);
    } catch { setErr(t(idioma).comu.error); }
    setEnviant(false); onEnviant?.(false);
  };
  const prou = paraules >= Math.round(tasca.paraulesMin * 0.6);
  const lliurar = useRef(() => {}); lliurar.current = () => { if (!res && !enviant && prou) enviar(); };
  useEffect(() => { if (tancar) lliurar.current(); }, [tancar]);

  // Com a l'examen: la correcció no es veu fins al final del simulacre.
  if (res && context) return <div className="full"><p className="full-cap">{tasca.titol}</p><p className="mt-3 text-[18px] font-semibold text-apte" role="status">{t(idioma).simulacre.lliurada}</p><p className="mt-1 text-[15px] text-secundari">{t(idioma).simulacre.lliuradaText}</p></div>;
  if (res) return (
    <div>
      <Correccio idioma={idioma} r={res} text={text} regles={regles} onReescriure={() => setRes(null)} />
      <div className="mt-6 flex gap-2"><Link className="boton-sec flex-1" href={`/${idioma}/escriure`}>{d.altraTasca}</Link><Link className="boton-primari flex-1" href={`/${idioma}/avui`}>{t(idioma).nav.avui}</Link></div>
    </div>
  );

  return (
    <div className="full">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">{senseEnunciat ? <h2 className="text-[22px]">{d.teu}</h2> : <><p className="full-cap">{tasca.nivell} · {tasca.paraulesMin}–{tasca.paraulesMax} {d.paraules} · {tasca.minuts} min</p><h2 className="mt-1 text-[22px]">{tasca.titol}</h2></>}</div>
        {context ? null : <div className="shrink-0 text-right"><p className="text-[13px] text-secundari">{d.temps}</p><Temporitzador segons={tasca.minuts * 60} /></div>}
      </div>
      {senseEnunciat ? null : <p className="mt-4 whitespace-pre-line text-[17px] leading-relaxed" lang="ca">{tasca.enunciat}</p>}
      {tasca.fonts?.length && !senseEnunciat ? (
        <div className="mt-3">
          <button type="button" className={`boton-text text-[15px] ${context ? 'hidden' : ''}`} aria-expanded={fontsObertes} onClick={() => setFontsObertes((v) => !v)}>{d.fonts} ({tasca.fonts.length})</button>
          {fontsObertes || context ? <div className="mt-2 grid gap-2">{tasca.fonts.map((f, i) => <div key={i} className="rounded-[6px] bg-paper p-3 text-[15px]"><p className="font-semibold">{f.titol}</p><p className="mt-1 whitespace-pre-line leading-relaxed">{f.text}</p></div>)}</div> : null}
        </div>
      ) : null}
      <textarea className="campo mt-4 min-h-64 text-[17px]" value={text} readOnly={tancar || enviant} onChange={(e) => escriure(e.target.value)} lang="ca" spellCheck={false} placeholder={`${t(idioma).diag.escriu}…`} aria-label={tasca.titol} />
      <div className="mt-2 flex items-center justify-between text-[14px] text-secundari">
        <span className={`tab ${!paraules ? '' : paraules < tasca.paraulesMin || paraules > tasca.paraulesMax ? 'text-vermell' : 'text-apte'}`}>{paraules} {d.paraules}{paraules < tasca.paraulesMin ? ` · ${d.minimParaules(tasca.paraulesMin).toLowerCase()}` : ''}</span>
        {clau && text ? <span className="text-right">{d.esborrany}</span> : null}
      </div>
      {err ? <p className="mt-2 text-[15px] text-vermell" role="alert">{err}</p> : null}
      {esgotada ? <p className="mt-2 rounded-[6px] bg-boli-tenue p-3 text-[15px]">{d.quotaEsgotada} <Link className="underline" href={`/${idioma}/preus`}>{t(idioma).avui.veurePreus}</Link></p> : null}
      <button type="button" className="boton-primari mt-4 w-full" disabled={enviant || !prou || !!esgotada} onClick={enviar}>{enviant ? (context ? t(idioma).simulacre.lliurant : d.corregint) : context ? t(idioma).simulacre.lliurar : d.enviar}</button>
    </div>
  );
}
