'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';

/** Bescanvia un codi. L'enllaç /regal?codi=XXXX ja el porta escrit; sense compte, passa per crear-lo i torna aquí amb el codi. */
export default function FormRegal({ idioma }: { idioma: Idioma }) {
  const d = t(idioma).regal;
  const router = useRouter();
  const [codi, setCodi] = useState('');
  const [err, setErr] = useState('');
  const [fins, setFins] = useState('');
  const [enviant, setEnviant] = useState(false);
  useEffect(() => { setCodi(new URLSearchParams(location.search).get('codi')?.toUpperCase().slice(0, 40) ?? ''); }, []);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setEnviant(true);
    try {
      const r = await fetch('/api/regal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codi }) });
      if (r.status === 401) { router.push(`/${idioma}/entrar?mode=crear&seguent=${encodeURIComponent(`/${idioma}/regal?codi=${encodeURIComponent(codi)}`)}`); return; }
      const j = await r.json();
      if (r.ok) setFins(new Date(j.fins).toLocaleDateString(idioma === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }));
      else setErr(r.status === 409 ? d.usat : r.status === 404 || r.status === 400 ? d.errorCodi : t(idioma).comu.error);
    } catch { setErr(t(idioma).comu.error); }
    setEnviant(false);
  };
  if (fins) return <div className="mt-6" role="status"><p className="ample text-[20px]">{d.fet(fins)}</p><Link className="boton-primari mt-5" href={`/${idioma}/avui`}>{d.comenca}</Link></div>;
  return (
    <form onSubmit={enviar} className="mt-6 grid gap-3">
      <label className="text-[15px] font-semibold" htmlFor="codi">{d.camp}</label>
      <input id="codi" className="campo tab uppercase" value={codi} onChange={(e) => setCodi(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required />
      {err ? <p className="text-[16px] text-vermell" role="alert">{err}</p> : null}
      <button className="boton-primari" type="submit" disabled={enviant || !codi.trim()}>{enviant ? '…' : d.boto}</button>
    </form>
  );
}
