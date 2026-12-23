'use client';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import pais from '@/config/paises/es.json';
import { llegirEstat, reiniciarSync } from '@/lib/estat';

export default function FormulariEntrar({ idioma }: { idioma: Idioma }) {
  const d = t(idioma).login;
  const router = useRouter();
  const sp = useSearchParams();
  const token = sp.get('token');
  const desti = sp.get('seguent') ?? '';
  const seguent = /^\/(ca|es)(\/|$)/.test(desti) ? desti : `/${idioma}/avui`; // només rutes d'aquesta web
  const [mode, setMode] = useState<'entrar' | 'crear' | 'recuperar' | 'nova'>(token ? 'nova' : sp.get('mode') === 'crear' ? 'crear' : 'entrar');
  const [email, setEmail] = useState(''); const [clau, setClau] = useState(''); const [accepto, setAccepto] = useState(false);
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [carregant, setCarregant] = useState(false);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setOk(''); setCarregant(true);
    try {
      if (mode === 'recuperar') { await fetch('/api/auth/recuperar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, idioma }) }); setOk(d.enviat); setCarregant(false); return; }
      if (mode === 'nova') { const r = await fetch('/api/auth/nova-clau', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, clau }) }); if (!r.ok) { setErr(t(idioma).comu.error); setCarregant(false); return; } reiniciarSync(); router.push(seguent); return; }
      const perfil = llegirEstat().perfil;
      const r = await fetch(`/api/auth/${mode === 'crear' ? 'registre' : 'entrar'}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, clau, idioma, accepto, nivell: perfil?.nivell, convocatoria: perfil?.convocatoria }) });
      const j = await r.json();
      if (!r.ok) { setErr(j.error === 'existeix' ? d.existe : j.error === 'curta' ? d.corta : j.error === 'accepto' ? d.acepto : r.status === 429 ? (idioma === 'ca' ? 'Massa intents. Espera uns minuts.' : 'Demasiados intentos. Espera unos minutos.') : d.error); setCarregant(false); return; }
      reiniciarSync(); router.push(seguent); router.refresh();
    } catch { setErr(t(idioma).comu.error); setCarregant(false); }
  };
  return (
    <form onSubmit={enviar} className="tarjeta grid gap-3">
      <h1 className="text-[28px]">{mode === 'recuperar' ? d.recuperar : mode === 'nova' ? d.nova : mode === 'crear' ? d.crear : d.titulo}</h1>
      {mode === 'entrar' || mode === 'crear' ? <div className="grid grid-cols-2 gap-1 rounded-[8px] border border-linia p-1" role="tablist" aria-label={d.titulo}>{([['crear', d.socNou], ['entrar', d.jaTinc]] as const).map(([m, nom]) => <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(''); setOk(''); }} className={`min-h-11 rounded-[6px] px-2 text-[15px] font-semibold transition-[background-color,color] duration-150 ${mode === m ? 'bg-tinta text-white' : 'text-secundari hover:bg-boli-tenue'}`}>{nom}</button>)}</div> : null}
      {mode === 'recuperar' ? <p className="text-sm text-secundari">{d.recuperarText}</p> : null}
      {mode === 'crear' ? <p className="text-[15px] text-secundari">{t(idioma).nou.portaText(pais.provaDies)}</p> : null}
      {mode !== 'nova' ? <label className="grid gap-1.5 text-[15px] font-semibold">{d.email}<input className="campo font-normal" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label> : null}
      {mode !== 'recuperar' ? <label className="grid gap-1.5 text-[15px] font-semibold">{d.clave}<input className="campo font-normal" type="password" value={clau} onChange={(e) => setClau(e.target.value)} required minLength={8} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} /></label> : null}
      {mode === 'crear' ? <label className="flex items-start gap-3 py-1 text-[15px]"><input type="checkbox" checked={accepto} onChange={(e) => setAccepto(e.target.checked)} required className="mt-0.5 h-5 w-5 shrink-0 accent-boli" /><span>{d.acepto}: <a className="underline" href={`/${idioma}/legal/condicions`} target="_blank">{d.llegir}</a>, <a className="underline" href={`/${idioma}/legal/privadesa`} target="_blank">{d.i}</a></span></label> : null}
      {err ? <p className="text-[15px] text-vermell" role="alert">{err}</p> : null}
      {ok ? <p className="text-[15px] text-apte" role="status">{ok}</p> : null}
      <button className="boton-primari" type="submit" disabled={carregant}>{mode === 'crear' ? d.crear : mode === 'recuperar' ? d.recuperar : mode === 'nova' ? d.canviar : d.entrar}</button>
      {mode === 'entrar' ? <button type="button" className="boton-text justify-self-start text-[15px]" onClick={() => { setMode('recuperar'); setErr(''); }}>{d.recuperar}</button> : mode === 'crear' ? null : <button type="button" className="boton-text justify-self-start text-[15px]" onClick={() => { setMode('entrar'); setErr(''); setOk(''); }}>{d.jaTinc}</button>}
      {mode === 'entrar' || mode === 'crear' ? <p className="text-[14px] text-secundari">{d.perQue}</p> : null}
    </form>
  );
}
