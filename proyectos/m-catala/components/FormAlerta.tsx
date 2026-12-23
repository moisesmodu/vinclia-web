'use client';
import { useState } from 'react';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';

export default function FormAlerta({ idioma }: { idioma: Idioma }) {
  const d = t(idioma).convocatories;
  const [email, setEmail] = useState(''); const [nivell, setNivell] = useState('C1'); const [estat, setEstat] = useState<'' | 'enviant' | 'ok' | 'err'>('');
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setEstat('enviant');
    try { const r = await fetch('/api/alerta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, nivell, idioma }) }); setEstat(r.ok ? 'ok' : 'err'); } catch { setEstat('err'); }
  };
  return (
    <section className="regla" aria-labelledby="alerta">
      <h2 id="alerta" className="text-[22px]">{d.alerta}</h2>
      <p className="mt-2 text-[15px] text-secundari">{d.alertaText}</p>
      {estat === 'ok' ? <p className="mt-4 font-semibold text-apte" role="status">{d.gracies}</p> : (
        <form className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_96px_auto]" onSubmit={enviar}>
          <label className="grid gap-1.5 text-[15px] font-semibold">{d.correu}<input className="campo font-normal" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="grid gap-1.5 text-[15px] font-semibold">{d.nivell}<select className="campo font-normal" value={nivell} onChange={(e) => setNivell(e.target.value)}>{['B1', 'B2', 'C1', 'C2'].map((n) => <option key={n}>{n}</option>)}</select></label>
          <button className="boton-primari" type="submit" disabled={estat === 'enviant'}>{d.enviar}</button>
        </form>
      )}
      {estat === 'err' ? <p className="mt-3 text-[15px] text-vermell" role="alert">{d.error}</p> : null}
    </section>
  );
}
