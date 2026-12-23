import 'server-only';
import type { Nivell, Tasca } from '../tipos';
import { detectar, type ErrorText } from './regles';
import { comprovarLT } from './languagetool';
import { avaluarCriteris, hiHaLLM, type AvaluacioCriteris } from './llm';
import type { Criteri } from './rubrica';
import { avisosEncarrec, fusionar, limitarCriteris, notaDensitat, notaExamen, sostreDe, type Avis, type NotaExamen } from './puntuacio';

/** Correcció escrita per criteris en menys de 60 segons: (1) regles pròpies, (2) LanguageTool amb les regles de Softcatalà per al que és
 *  segur, (3) model de llenguatge per a la nota dels quatre criteris, el tema i els errors prioritaris; quan dubta, «possible error».
 *  Només compten com a errors els `segur`. Si el model no està disponible, NO hi ha nota (`nota` i `criteris` són null): es tornen els
 *  errors detectats i prou. Comptar connectors no diu si algú aprova, i una nota inventada és pitjor que cap. */
export type ResultatCorreccio = {
  paraules: number; motor: 'regles' | 'lt' | 'lt+llm' | 'llm';
  errors: ErrorText[]; possibles: { fragment: string; dubte: string; offset?: number; forma?: string; regla?: string; origen?: ErrorText['origen'] }[];
  criteris: Record<Criteri, { nota: number; comentari: string }> | null;
  nota: NotaExamen | null;
  /** Fora de tema, còpia de les fonts, extensió. Amb `sostre`, limiten la nota. */
  avisos: Avis[]; temaMotiu?: string; parts: { part: string; complerta: boolean }[];
  prioritaris: { fragment: string; forma: string; explicacio: string; regla?: string }[];
  resum: string; reescriptura?: string;
  ms: number; tokensIn: number; tokensOut: number;
  /** false si LanguageTool ha fallat: la llista d'errors segurs és parcial. */
  ltOk: boolean;
};

/** El mateix error repetit al text («tinc que» tres cops) ocupa un sol lloc entre els prioritaris. */
const mateixError = (a: { fragment: string; forma: string }, b: { fragment: string; forma: string }) =>
  a.fragment.toLowerCase() === b.fragment.toLowerCase() && a.forma.toLowerCase() === b.forma.toLowerCase();

export async function corregir(nivell: Nivell, text: string, tasca: Tasca | null, idiomaExpl = 'ca'): Promise<ResultatCorreccio> {
  const inici = Date.now();
  const paraules = text.trim().split(/\s+/).filter(Boolean).length;
  const propis = detectar(text);
  const lt = await comprovarLT(text);
  const errors = fusionar(propis.filter((e) => e.segur), lt.errors.filter((e) => e.segur));
  const missatge = (e: ErrorText) => (idiomaExpl === 'ca' ? e.missatge.ca : e.missatge.es);
  const possibles: ResultatCorreccio['possibles'] = fusionar(errors, propis.filter((e) => !e.segur), lt.errors.filter((e) => !e.segur))
    .filter((e) => !e.segur).map((e) => ({ fragment: e.fragment, dubte: missatge(e), offset: e.offset, forma: e.forma, regla: e.regla, origen: e.origen }));

  const llm: AvaluacioCriteris | null = hiHaLLM() ? await avaluarCriteris(nivell, tasca, text, errors, idiomaExpl, Math.max(5000, 55000 - (Date.now() - inici))) : null;
  const avisos = avisosEncarrec(text, tasca, llm?.tema);
  let criteris: ResultatCorreccio['criteris'] = null;
  if (llm) {
    // El que és comprovable pesa la meitat de la nota de correcció; sense LanguageTool la densitat d'errors és parcial i no hi compta.
    const correccio = lt.ok ? Math.round((llm.criteris.correccio.nota + notaDensitat(errors.length, paraules)) / 2) : llm.criteris.correccio.nota;
    criteris = limitarCriteris({ ...llm.criteris, correccio: { ...llm.criteris.correccio, nota: correccio } }, avisos);
  }
  for (const p of llm?.possibles ?? []) {
    const offset = text.indexOf(p.fragment);
    if (![...errors, ...possibles].some((x) => x.offset !== undefined && offset < x.offset + x.fragment.length && x.offset < offset + p.fragment.length)) possibles.unshift({ fragment: p.fragment, dubte: p.dubte, offset });
  }
  const prioritaris = llm?.errorsPrioritaris.length ? llm.errorsPrioritaris : errors.filter((e, i) => errors.findIndex((x) => mateixError(x, e)) === i).slice(0, 3).map((e) => ({ fragment: e.fragment, forma: e.forma, explicacio: missatge(e), regla: e.regla || undefined }));
  return {
    paraules, motor: llm ? (lt.ok ? 'lt+llm' : 'llm') : lt.ok ? 'lt' : 'regles',
    errors: errors.slice(0, 60), possibles: possibles.slice(0, 6), criteris, nota: criteris ? notaExamen(nivell, criteris, sostreDe(avisos)) : null,
    avisos, temaMotiu: llm && llm.tema !== 'si' ? llm.temaMotiu : undefined, parts: llm?.parts ?? [], prioritaris,
    resum: llm?.resum ?? '', reescriptura: llm?.reescriptura, ms: Date.now() - inici, tokensIn: llm?.tokensIn ?? 0, tokensOut: llm?.tokensOut ?? 0, ltOk: lt.ok,
  };
}
