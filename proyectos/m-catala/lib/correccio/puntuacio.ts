import type { Examen, Nivell, Tasca } from '../tipos';
import examensJson from '../../config/examens.json';
import type { ErrorText } from './regles';
import type { Criteri, Tema } from './rubrica';

/** Part comprovable de la correcció: còpia de les fonts, extensió, densitat d'errors i topalls de nota. Funcions pures (tests/correccio.test.ts). */

const mots = (s: string) => s.normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").match(/[\p{L}\p{N}'·]+/gu) ?? [];
const N = 6;

/** Paraules del text que formen part d'una seqüència de 6 o més paraules idèntica a les fonts o a l'enunciat. Sis paraules seguides ja no
 *  són coincidència ni fraseologia comuna; una xifra o una expressió de l'enunciat («tres dies per setmana») no hi arriba. */
export function detectarCopia(text: string, tasca: Pick<Tasca, 'enunciat' | 'fonts'> | null): { paraules: number; percent: number } {
  const a = mots(text);
  if (!tasca || a.length < N) return { paraules: 0, percent: 0 };
  const origen = new Set<string>();
  for (const font of [tasca.enunciat, ...(tasca.fonts ?? []).map((f) => f.text)]) {
    const b = mots(font);
    for (let i = 0; i + N <= b.length; i++) origen.add(b.slice(i, i + N).join(' '));
  }
  const copiada = new Uint8Array(a.length);
  for (let i = 0; i + N <= a.length; i++) if (origen.has(a.slice(i, i + N).join(' '))) copiada.fill(1, i, i + N);
  const paraules = copiada.reduce((x, y) => x + y, 0);
  return { paraules, percent: Math.round((100 * paraules) / a.length) };
}

/** Fusiona llistes d'errors sense solapaments: entre dos que es trepitgen, guanya el de la llista anterior i, a igualtat, el més llarg. */
export function fusionar(...llistes: ErrorText[][]): ErrorText[] {
  const res: ErrorText[] = [];
  for (const l of llistes) for (const e of [...l].sort((x, y) => y.length - x.length || x.offset - y.offset))
    if (!res.some((x) => e.offset < x.offset + x.length && x.offset < e.offset + e.length)) res.push(e);
  return res.sort((x, y) => x.offset - y.offset);
}

/** Nota de correcció que es dedueix només de la densitat d'errors segurs. */
export const notaDensitat = (errors: number, paraules: number) => Math.max(1, Math.min(10, Math.round(10 - (paraules ? (100 * errors) / paraules : 0) * 2.2)));

/** `minim`: el que s'ha de treure en aquesta àrea per aprovar, en % (31,5 de 50 = 63 % al C1). Sense mínim propi, el de la part o el global. */
export type NotaExamen = { punts: number; max: number; percent: number; minim: number };
const minimDe = (nivell: Nivell) => {
  const ex = (examensJson.nivells as unknown as Record<Nivell, Examen>)[nivell];
  const a = ex.arees.find((x) => x.id === 'escrit');
  const minim = a?.minimPunts && a.puntsMax ? (100 * a.minimPunts) / a.puntsMax : ex.parts.escrita.minim ?? ex.aptoGlobal ?? 60;
  return { minim: Math.round(minim * 10) / 10, max: a?.puntsMax ?? (nivell === 'C2' ? 50 : 10) };
};
/** Nota sobre l'escala de l'àrea escrita de l'examen: al C1, sobre els 50 punts de l'àrea 1 (mínim 31,5; surt de config/examens.json); a B1 i
 *  B2, sobre 10. Els punts (de mig en mig) i el percentatge s'arrodoneixen avall: 31,3 punts no poden sortir com a 31,5, que és aprovar. */
export function notaExamen(nivell: Nivell, criteris: Record<Criteri, { nota: number }>, sostre = 100): NotaExamen {
  const mitjana = (criteris.adequacio.nota + criteris.coherencia.nota + criteris.correccio.nota * 1.5 + criteris.riquesa.nota) / 4.5;
  const { minim, max } = minimDe(nivell);
  const sobre = Math.min(sostre / 10, mitjana) + 1e-9;
  return { punts: Math.floor(((sobre * max) / 10) * 2) / 2, max, percent: Math.floor(sobre * 10), minim };
}

export type Avis = { tipus: 'fora-tema' | 'tema-parcial' | 'copia' | 'curt' | 'llarg'; sostre?: number; dada?: number };

/** Avisos sobre l'encàrrec i topall de la nota (en %). Són regles d'Aprova, no del barem oficial: un text fora de tema, copiat o molt
 *  curt no demostra el nivell, per ben escrit que estigui, i la pantalla ho diu. `tema` és undefined si no s'ha pogut avaluar. */
export function avisosEncarrec(text: string, tasca: Pick<Tasca, 'enunciat' | 'fonts' | 'paraulesMin' | 'paraulesMax'> | null, tema?: Tema): Avis[] {
  const res: Avis[] = [];
  if (!tasca) return res;
  if (tema === 'no') res.push({ tipus: 'fora-tema', sostre: 30 });
  else if (tema === 'parcial') res.push({ tipus: 'tema-parcial' });
  const total = text.trim().split(/\s+/).filter(Boolean).length;
  const copia = detectarCopia(text, tasca);
  if (copia.percent >= 15) res.push({ tipus: 'copia', dada: copia.percent, sostre: copia.percent >= 40 ? 30 : undefined });
  const propies = total - copia.paraules;
  if (propies < tasca.paraulesMin * 0.6) { if (copia.percent < 40) res.push({ tipus: 'curt', dada: propies, sostre: 50 }); }
  else if (propies < tasca.paraulesMin * 0.9) res.push({ tipus: 'curt', dada: propies });
  else if (total > tasca.paraulesMax * 1.2) res.push({ tipus: 'llarg', dada: total });
  return res;
}

/** Aplica als criteris el que diuen els avisos (p. ex. l'adequació no pot ser alta si el text és d'un altre tema). */
export function limitarCriteris<T extends Record<Criteri, { nota: number }>>(criteris: T, avisos: Avis[]): T {
  const topall: Partial<Record<Criteri, number>> = {};
  const posa = (k: Criteri, v: number) => { topall[k] = Math.min(topall[k] ?? 10, v); };
  for (const a of avisos) {
    if (a.tipus === 'fora-tema') posa('adequacio', 1);
    if (a.tipus === 'tema-parcial') posa('adequacio', 5);
    if (a.tipus === 'copia') { posa('adequacio', a.sostre ? 2 : 5); posa('riquesa', a.sostre ? 3 : 6); }
    if (a.tipus === 'curt') posa('adequacio', a.sostre ? 3 : 6);
    if (a.tipus === 'llarg') posa('adequacio', 7);
  }
  return Object.fromEntries(Object.entries(criteris).map(([k, v]) => [k, { ...v, nota: Math.min(v.nota, topall[k as Criteri] ?? 10) }])) as T;
}
export const sostreDe = (avisos: Avis[]) => Math.min(100, ...avisos.map((a) => a.sostre ?? 100));
