/** Nota en l'escala real de l'examen: barra amb la marca del mínim i la nota en punts (33/50) quan n'hi ha. Sense mesurar (`valor` null): ratlla, cap número. */
export default function Escala({ valor, minim, llindar, punts, max, nom, extra, buit }: { valor: number | null; minim?: number; /** Referència per al color quan l'àrea no té mínim propi (la nota global que cal). */ llindar?: number; punts?: number; max?: number; nom: string; extra?: React.ReactNode; buit?: string }) {
  const ref = minim ?? llindar;
  const sota = ref !== undefined && valor !== null && valor < ref;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[15px] leading-snug">{nom}{extra}</span>
        <span className="num shrink-0 text-[17px]">{valor === null ? <span className="text-[14px] font-normal text-terciari" style={{ fontStretch: '100%', letterSpacing: 0 }}>{buit ?? '—'}</span> : punts !== undefined && max ? <>{String(punts).replace('.', ',')}<span className="text-terciari">/{max}</span></> : <>{valor}<span className="text-[13px] text-terciari"> %</span></>}</span>
      </div>
      <div className="escala mt-2" aria-hidden="true">
        {valor === null ? null : <div className={`valor ${sota ? 'sota' : ''}`} style={{ width: `${Math.max(2, Math.min(100, valor))}%` }} />}
        {minim !== undefined ? <div className="minim" style={{ left: `${minim}%` }} title={`mínim ${minim} %`} /> : null}
      </div>
    </div>
  );
}
