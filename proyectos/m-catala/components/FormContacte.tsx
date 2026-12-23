'use client';
import { useState } from 'react';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';

export default function FormContacte({ idioma }: { idioma: Idioma }) {
  const d = t(idioma).contacte;
  const [email, setEmail] = useState(''); const [text, setText] = useState(''); const [estat, setEstat] = useState<'' | 'enviant' | 'ok' | 'err'>('');
  if (estat === 'ok') return <p className="regla font-semibold" role="status">{d.gracies}</p>;
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setEstat('enviant');
    try { const r = await fetch('/api/contacte', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, text }) }); setEstat(r.ok ? 'ok' : 'err'); } catch { setEstat('err'); }
  };
  return (
    <form className="grid gap-4" onSubmit={enviar}>
      <label className="grid gap-1.5 text-[15px] font-semibold"><span>{d.email} <span className="font-normal text-secundari">({d.opcional})</span></span><input className="campo font-normal" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="grid gap-1.5 text-[15px] font-semibold">{d.missatge}<textarea className="campo min-h-40 font-normal" value={text} onChange={(e) => setText(e.target.value)} required minLength={5} maxLength={4000} /></label>
      {estat === 'err' ? <p className="text-[15px] text-vermell" role="alert">{d.error}</p> : null}
      <button className="boton-primari sm:justify-self-start" type="submit" disabled={estat === 'enviant'}>{d.enviar}</button>
    </form>
  );
}
