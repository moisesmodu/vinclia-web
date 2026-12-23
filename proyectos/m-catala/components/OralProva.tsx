'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import { useEstat } from '@/lib/estat';
import { aturar, parlar } from '@/lib/client/veu';
import { escoltar, hiHaReconeixement, type Escolta } from '@/lib/client/reconeixement';
import type { ProvaOral, ResultatProvaOral } from '@/lib/oral-prova';
import Segments from './ui/Segments';

type Fase = 'inici' | 'escolta' | 'preparacio' | 'pregunta' | 'parlant' | 'revisio' | 'enviant' | 'resultat';
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;

/** Simulacre oral: preparació amb compte enrere, monòleg o diàleg (l'examinador pregunta en veu alta) i correcció sobre la transcripció. */
export default function OralProva({ idioma, prova, minim }: { idioma: Idioma; prova: ProvaOral; minim: number }) {
  const d = t(idioma).oralProva;
  const crit = t(idioma).escriure.criteris;
  const [estat] = useEstat();
  const [fase, setFase] = useState<Fase>('inici');
  const [torn, setTorn] = useState(0);
  const [resta, setResta] = useState(0);
  const [notes, setNotes] = useState('');
  const [viu, setViu] = useState('');
  const [respostes, setRespostes] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<ResultatProvaOral | null>(null);
  const [disponible, setDisponible] = useState(true);
  const [escoltes, setEscoltes] = useState(0);
  const [sonant, setSonant] = useState(false);
  const [guio, setGuio] = useState(false);
  const escolta = useRef<Escolta | null>(null);
  const parlats = useRef(0);
  const inici = useRef(0);
  const torns = prova.torns ?? [];
  const nTorns = Math.max(1, torns.length);

  useEffect(() => { setDisponible(hiHaReconeixement()); return () => { aturar(); escolta.current?.parar(); }; }, []);

  const parlarJo = useCallback(() => {
    aturar(); setErr(''); setViu('');
    const e = escoltar(setViu, (m) => { escolta.current = null; setErr(m === 'micro' ? t(idioma).oral.senseMicro : d.senseXarxa); setFase('inici'); });
    if (!e) { setErr(t(idioma).oral.senseReconeixement); setFase('inici'); return; }
    escolta.current = e; inici.current = Date.now(); setResta(prova.segons); setFase('parlant');
  }, [idioma, d, prova.segons]);

  const pregunta = useCallback((i: number) => { setTorn(i); setFase('pregunta'); parlar(prova.torns![i], 'central'); }, [prova.torns]);

  // Acabada la preparació: al monòleg es parla; al diàleg comença l'examinador.
  const aParlar = useCallback(() => { if (prova.tipus === 'dialeg') pregunta(0); else parlarJo(); }, [prova.tipus, pregunta, parlarJo]);

  const acabarTorn = useCallback(async () => {
    const e = escolta.current; if (!e) return;
    escolta.current = null;
    parlats.current += Math.round((Date.now() - inici.current) / 1000);
    const text = await e.parar();
    setRespostes((r) => { const n = [...r]; n[torn] = text; return n; });
    if (torn + 1 < nTorns) pregunta(torn + 1); else setFase('revisio');
  }, [torn, nTorns, pregunta]);

  useEffect(() => {
    if (fase !== 'preparacio' && fase !== 'parlant') return;
    if (resta <= 0) { if (fase === 'preparacio') aParlar(); else acabarTorn(); return; }
    const id = setTimeout(() => setResta((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [fase, resta, aParlar, acabarTorn]);

  const comencar = () => {
    setRespostes([]); setRes(null); setErr(''); setTorn(0); parlats.current = 0;
    if (prova.tipus === 'dialeg' && !prova.preparacio) pregunta(0); else if (prova.font?.tipus === 'audio') { setEscoltes(0); setGuio(false); setFase('escolta'); } else preparar();
  };
  const preparar = () => { aturar(); setSonant(false); setResta(prova.preparacio ?? 60); setFase('preparacio'); };
  const escoltarFont = async () => {
    if (!prova.font || escoltes >= 2) return;
    setEscoltes((n) => n + 1); setSonant(true);
    if ((await parlar(prova.font.text, 'central', 1, undefined, () => setSonant(false))) === 'cap') { aturar(); setSonant(false); setGuio(true); }
  };
  const enviar = async () => {
    setFase('enviant'); setErr('');
    try {
      const r = await fetch('/api/oral-prova', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ provaId: prova.id, respostes, segons: parlats.current, idiomaExpl: estat?.perfil?.idiomaExpl ?? idioma }) });
      if (r.ok) { setRes((await r.json()) as ResultatProvaOral); setFase('resultat'); return; }
      setErr(r.status === 402 ? t(idioma).oral.quotaEsgotada : r.status === 503 ? d.senseNota : r.status === 400 ? d.curt : t(idioma).comu.error);
    } catch { setErr(t(idioma).comu.error); }
    setFase('revisio');
  };
  const massaPoc = respostes.join(' ').trim().split(/\s+/).filter(Boolean).length < 15; // el mateix mínim que l'API
  const avis = err ? <p className="mt-4 rounded-[8px] bg-vermell-tenue p-3 text-[16px] text-vermell" role="alert">{err}</p> : null;

  if (fase === 'resultat' && res) return (
    <div className="grid gap-6" aria-live="polite">
      <div>
        <p className="text-[15px] text-secundari">{d.nota}</p>
        <p className="num text-[56px] leading-none">{res.percent}<span className="text-[26px] text-terciari">%</span></p>
        <p className={`mt-2 text-[15px] font-semibold ${res.percent >= minim ? 'text-apte' : 'text-vermell'}`}>{res.percent >= minim ? d.passaria : d.noPassaria}<span className="font-normal text-terciari"> · {t(idioma).simulacre.minim} {Math.ceil(minim)} %</span></p>
        <p className="mt-3 text-[17px] leading-relaxed">{res.resum}</p>
        <p className="mt-2 text-[14px] text-terciari">{d.dades(res.paraules, res.paraulesMinut)} {d.limit}</p>
      </div>
      <div className="grid gap-4">{Object.entries(res.criteris).map(([k, c]) => <div key={k}><div className="flex items-baseline justify-between text-[15px]"><span className="font-semibold">{crit[k]}</span><span className="num">{c.nota}<span className="text-terciari">/10</span></span></div><div className="barra mt-1.5"><span style={{ width: `${c.nota * 10}%`, background: c.nota * 10 < minim ? '#E03A2F' : '#138A5C' }} /></div><p className="mt-1 text-[15px] text-secundari">{c.comentari}</p></div>)}</div>
      {res.millores.length ? <div className="regla"><p className="font-semibold">{d.millores}</p><ul className="mt-3 space-y-3 text-[16px]">{res.millores.map((m, i) => <li key={i}><span className="text-secundari">«{m.fragment}»</span><br /><strong className="text-apte">{m.forma}</strong><p className="mt-1 text-[15px] text-secundari">{m.explicacio}</p></li>)}</ul></div> : null}
      <div className="flex gap-2"><button type="button" className="boton-sec flex-1" onClick={comencar}>{d.repetir}</button><Link className="boton-primari flex-1" href={`/${idioma}/oral`}>{d.altra}</Link></div>
    </div>
  );

  return (
    <div className="full">
      <p className="full-cap">{prova.nivell} · {d.tipus[prova.tipus]}</p>
      <h1 className="mt-2 text-[26px]">{prova.titol}</h1>
      <p className="mt-3 text-[18px] leading-relaxed" lang="ca">{prova.consigna}</p>
      {fase === 'inici' ? <>
        <p className="mt-4 text-[15px] text-secundari">{prova.tipus === 'dialeg' ? d.comDialeg(nTorns, prova.segons) : d.comMonoleg(Math.round((prova.preparacio ?? 60) / 60 * 10) / 10, prova.segons / 60)}</p>
        {!disponible ? <p className="mt-4 rounded-[8px] bg-marcador-tenue p-3 text-[16px]">{t(idioma).oral.senseReconeixement}</p> : null}
        {avis}
        <button type="button" className="boton-primari mt-5 w-full text-[18px]" disabled={!disponible} onClick={comencar}>{d.comencar}</button>
        <p className="mt-3 text-[13px] text-terciari">{d.privadesa}</p>
      </> : null}
      {fase === 'escolta' && prova.font ? <>
        <p className="mt-5 text-[16px] leading-relaxed text-secundari">{d.escoltaText}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="boton-sec" onClick={escoltarFont} disabled={sonant || escoltes >= 2}>{sonant ? d.sonant : escoltes ? t(idioma).practica.escoltarAltraVegada : t(idioma).simulacre.escoltar}</button>
          <span className="text-[14px] text-terciari" role="status">{t(idioma).simulacre.escoltat(escoltes)}</span>
        </div>
        <textarea className="campo mt-3 min-h-32" lang="ca" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={d.notes} aria-label={d.notes} />
        {guio ? <div className="mt-4 rounded-[8px] bg-boli-tenue p-4"><p className="font-semibold" lang="ca">{prova.font.titol}</p>{prova.font.text.split(/\n+/).map((x, i) => <p key={i} className="mt-2 text-[16px] leading-relaxed" lang="ca">{x}</p>)}</div> : <button type="button" className="boton-text mt-2" onClick={() => setGuio(true)}>{d.veureGuio}</button>}
        <button type="button" className="boton-primari mt-4 w-full" onClick={preparar} disabled={!escoltes && !guio}>{d.aPreparar}</button>
      </> : null}
      {fase === 'preparacio' ? <>
        <div className="mt-5 flex items-baseline justify-between"><span className="text-[15px] text-secundari">{prova.tipus === 'dialeg' ? d.miraDades : d.prepara}</span><span className="num text-[28px]" role="timer">{mmss(resta)}</span></div>
        {prova.font?.tipus === 'lectura' ? <article className="mt-4 border-l-4 border-tinta pl-4" lang="ca"><h2 className="text-[19px]">{prova.font.titol}</h2>{prova.font.text.split(/\n+/).map((x, i) => <p key={i} className="mt-2 text-[17px] leading-relaxed">{x}</p>)}</article> : null}
        <textarea className="campo mt-3 min-h-32" lang="ca" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={d.notes} aria-label={d.notes} />
        <button type="button" className="boton-primari mt-4 w-full" onClick={aParlar}>{prova.tipus === 'dialeg' ? d.comencaDialeg : d.jaParlo}</button>
      </> : null}
      {fase === 'pregunta' || (fase === 'parlant' && prova.tipus === 'dialeg') ? <div className="mt-5"><Segments total={nTorns} actual={torn} /><p className="mt-4 border-l-4 border-tinta pl-4 text-[20px] font-semibold leading-snug" lang="ca">{torns[torn]}</p></div> : null}
      {fase === 'pregunta' ? <div className="mt-5 flex gap-2"><button type="button" className="boton-sec" onClick={() => parlar(torns[torn], 'central')}>{t(idioma).practica.escoltarAltraVegada}</button><button type="button" className="boton-primari flex-1" onClick={parlarJo}>{d.respon}</button></div> : null}
      {fase === 'parlant' ? <>
        {notes && prova.tipus === 'monoleg' ? <p className="mt-4 whitespace-pre-wrap rounded-[6px] bg-boli-tenue p-3 text-[15px]">{notes}</p> : null}
        <div className="mt-5 flex items-center justify-between"><span className="flex items-center gap-2 text-[15px] font-semibold text-vermell"><span className="inline-block h-2.5 w-2.5 rounded-full bg-vermell" aria-hidden="true" />{d.gravant}</span><span className="num text-[28px]" role="timer">{mmss(resta)}</span></div>
        <p className="mt-3 min-h-16 text-[16px] leading-relaxed text-secundari" lang="ca">{viu || d.parla}</p>
        <button type="button" className="boton mt-4 w-full" onClick={acabarTorn}>{torn + 1 < nTorns ? d.seguentPregunta : t(idioma).oral.parar}</button>
      </> : null}
      {fase === 'revisio' || fase === 'enviant' ? <>
        <p className="mt-5 font-semibold">{t(idioma).oral.transcripcio}</p>
        <div className="mt-2 space-y-3 text-[16px] leading-relaxed" lang="ca">{Array.from({ length: nTorns }, (_, i) => <div key={i}>{torns[i] ? <p className="text-[14px] text-terciari">{torns[i]}</p> : null}<p>{respostes[i] || '—'}</p></div>)}</div>
        <p className="mt-3 text-[14px] text-terciari">{d.revisa}</p>
        {massaPoc ? <p className="mt-4 rounded-[8px] bg-marcador-tenue p-3 text-[16px]" role="alert">{d.curt}</p> : avis}
        <div className="mt-5 flex gap-2"><button type="button" className="boton-sec" onClick={comencar} disabled={fase === 'enviant'}>{d.repetir}</button><button type="button" className="boton-primari flex-1" onClick={enviar} disabled={fase === 'enviant' || massaPoc}>{fase === 'enviant' ? t(idioma).escriure.corregint : d.corregir}</button></div>
      </> : null}
    </div>
  );
}
