'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Idioma, PreguntaGuia } from '@/lib/tipos';
import { t } from '@/lib/i18n';

/** Mini-test d'una guia: cada frase es corregeix en triar-la, amb el motiu. Sense registre ni crides al servidor. */
export default function TestGuia({ idioma, preguntes }: { idioma: Idioma; preguntes: PreguntaGuia[] }) {
  const ca = idioma === 'ca'; const d = t(idioma);
  const [tria, setTria] = useState<(number | null)[]>(() => preguntes.map(() => null));
  const fetes = tria.filter((x) => x !== null).length; const encerts = tria.filter((x, i) => x === preguntes[i].bona).length; const acabat = fetes === preguntes.length;
  return (
    <div>
      <p className="text-[15px] text-secundari">{ca ? 'Tria una opció a cada frase: es corregeix a l’instant i et diu per què.' : 'Elige una opción en cada frase: se corrige al instante y te dice por qué.'}</p>
      <ol className="mt-4 grid gap-4" style={{ listStyle: 'none', paddingLeft: 0 }}>
        {preguntes.map((q, i) => {
          const sel = tria[i], fet = sel !== null, be = sel === q.bona; const [abans, resta = ''] = q.frase.split('___'); const punt = /^[.,;:!?]+/.exec(resta)?.[0] ?? '';
          return (
            <li key={q.frase} className="full m-0">
              <p className="full-cap m-0"><span>Pregunta {i + 1} de {preguntes.length}</span></p>
              <p id={`tg-${i}`} lang="ca" className="mt-2 text-[19px] leading-snug">{abans}<span className="whitespace-nowrap"><span className={`buit${punt ? ' mr-0' : ''}`}>{fet ? q.opcions[q.bona] : '\u00a0'}</span>{punt}</span>{resta.slice(punt.length)}</p>
              <div className="mt-3 grid gap-2" role="group" aria-labelledby={`tg-${i}`}>
                {q.opcions.map((o, j) => <button key={o} type="button" lang="ca" disabled={fet} aria-pressed={fet ? undefined : false} className={`opcio ${fet ? (j === q.bona ? 'opcio-ok' : sel === j ? 'opcio-mal' : '') : ''}`} onClick={() => setTria((v) => v.map((x, k) => (k === i ? j : x)))}><span className="lletra" aria-hidden="true">{String.fromCharCode(97 + j)}</span><span>{o}{fet && sel === j ? <span className="sr-only"> ({idioma === 'ca' ? 'la teva resposta' : 'tu respuesta'})</span> : null}</span></button>)}
              </div>
              <div aria-live="polite">{fet ? <p className="mb-0 mt-3 text-[15px] leading-relaxed"><strong className={be ? 'text-apte' : 'text-vermell'}>{be ? d.practica.correcte : d.practica.incorrecte}.</strong> {q.perque[idioma]}</p> : null}</div>
            </li>);
        })}
      </ol>
      <div aria-live="polite">
        {acabat ? (
          <div className="regla mt-5">
            <p className="m-0 text-[20px] font-bold">{ca ? `Has encertat ${encerts} de ${preguntes.length}` : `Has acertado ${encerts} de ${preguntes.length}`}</p>
            <p className="mb-0 mt-1 text-[15px] text-secundari">{ca ? 'Això només és un tema. El diagnòstic mira la gramàtica, la lectura i l’escriptura en 12 minuts, sense registre.' : 'Esto es solo un tema. El diagnóstico mira la gramática, la lectura y la escritura en 12 minutos, sin registro.'}</p>
            <div className="mt-4 flex flex-wrap gap-2"><Link href={`/${idioma}/comencar`} className="boton-primari">{d.hero.cta}</Link><button type="button" className="boton-sec" onClick={() => setTria(preguntes.map(() => null))}>Repetir el test</button></div>
          </div>
        ) : <p className="mt-4 text-[14px] text-secundari">{fetes} / {preguntes.length}</p>}
      </div>
    </div>
  );
}
