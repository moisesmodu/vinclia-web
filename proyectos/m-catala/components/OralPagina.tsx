'use client';
import type { Idioma, Nivell } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import { useEstat } from '@/lib/estat';
import { provesOrals } from '@/lib/oral-prova';
import Fila from './Fila';

/** Temes de monòleg i diàleg. Sense perfil es veuen tots els nivells; amb perfil, només el teu. */
export default function OralPagina({ idioma }: { idioma: Idioma }) {
  const [estat] = useEstat();
  const d = t(idioma).oralProva; const meu = estat?.perfil?.nivell;
  const nivells = ([...new Set(provesOrals.map((p) => p.nivell))] as Nivell[]).filter((n) => !meu || !provesOrals.some((p) => p.nivell === meu) || n === meu);
  return (
    <>
      {nivells.map((n) => (
        <section key={n} className="mt-8">
          <h2>{n}</h2>
          <ul className="mt-3 divide-y divide-linia border-y border-linia">
            {provesOrals.filter((p) => p.nivell === n).map((p) => <li key={p.id}><Fila href={`/${idioma}/oral/prova/${p.id}`} titol={p.titol} lang="ca" detall={d.tipus[p.tipus]} /></li>)}
          </ul>
        </section>
      ))}
    </>
  );
}
