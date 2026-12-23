import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';

const NOTES: [string, number][] = [['adequacio', 8], ['coherencia', 7], ['correccio', 5], ['riquesa', 6]];

/** Portada: com es veu una correcció. És un exemple fix i la pantalla ho diu. */
export default function ExempleCorreccio({ idioma }: { idioma: Idioma }) {
  const ca = idioma === 'ca'; const n = t(idioma).nou; const crit = t(idioma).escriure.criteris;
  const errors = ca
    ? [['tinc que', 'he de', "L'obligació es diu amb «haver de»."], ['degut a que', 'perquè', 'La causa es diu amb «perquè» o «ja que».']]
    : [['tinc que', 'he de', 'La obligación se dice con «haver de».'], ['degut a que', 'perquè', 'La causa se dice con «perquè» o «ja que».']];
  return (
    <section className="seccio">
      <h2>{n.exempleTitol}</h2>
      <p className="mt-2 max-w-[56ch] text-[16px] leading-relaxed text-secundari">{n.exempleText}</p>
      <div className="full mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-12 lg:p-8">
        <div>
          <p className="full-cap"><span>{n.exemple}</span><span>C1</span></p>
          <p className="mt-4 text-[18px] leading-[1.7]" lang="ca">Benvolguda Marta, <span className="marcat">tinc que</span> demanar-te un canvi de torn. Dijous vaig al metge i no puc canviar l&apos;hora <span className="marcat">degut a que</span> la consulta només obre als matins.</p>
          <ul className="mt-5 space-y-3 text-[16px]">
            {errors.map(([mal, be, per]) => <li key={mal}><span className="text-secundari line-through decoration-vermell" lang="ca">{mal}</span> <strong className="text-apte" lang="ca">{be}</strong><span className="block text-[15px] text-secundari">{per}</span></li>)}
          </ul>
        </div>
        <dl className="grid content-center gap-4">
          {NOTES.map(([k, v]) => <div key={k}><div className="flex items-baseline justify-between text-[15px]"><dt className="font-semibold">{crit[k]}</dt><dd className="num">{v}<span className="text-terciari">/10</span></dd></div><div className="barra mt-1.5" aria-hidden="true"><span style={{ width: `${v * 10}%`, background: v < 6 ? '#E03A2F' : '#138A5C' }} /></div></div>)}
        </dl>
      </div>
    </section>
  );
}
