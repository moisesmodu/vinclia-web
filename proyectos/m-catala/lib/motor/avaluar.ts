import type { Item } from '../tipos';

/** Normalització per comparar respostes: majúscules, NFC, apòstrofs, guionets i punts volats de qualsevol teclat, espais i puntuació final.
 *  Els accents, la l·l i el guionet es conserven: són part de la resposta. */
export function normalitzar(s: string): string {
  return s.normalize('NFC').replace(/[\u00ad\u200b-\u200d\ufeff]/g, '')
    .replace(/[’‘`´ʼʹ′＇]/g, "'").replace(/[‐‑‒−]/g, '-').replace(/ŀ/g, 'l·').replace(/Ŀ/g, 'L·').replace(/[•∙⋅‧・]/g, '·')
    .replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").replace(/ ([,;:.!?])/g, '$1').trim().replace(/[\s.!?;:,…]+$/g, '').toLowerCase();
}

export const senseAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

export type Avaluacio = { correcte: boolean; esperada: string[]; detall?: { paraula: string; ok: boolean }[]; precisio?: number; errades?: number; quasi?: boolean };

/** Opcions de comparació paraula a paraula. `tolerancia` = lletres de diferència (Levenshtein) admeses en paraules de més de
 *  `minLletres` lletres; `ignorarAccents` compara sense diacrítics (només per detectar el cas «només accents», mai per donar per bo). */
export type OpcionsAlineament = { tolerancia?: number; minLletres?: number; ignorarAccents?: boolean };

/** Corregeix una resposta segons el tipus d'ítem. `quasi` = només difereix en accents (es marca incorrecte però s'explica: «només accents»).
 *  - Opcions: índex exacte.
 *  - Dictat: comparació paraula a paraula **exacta** (tolerància 0): els accents, b/v, s/ss, l·l i apòstrofs són precisament el que
 *    s'avalua. Una sola paraula malament ja és una errada (i torna al repàs).
 *    Una paraula de més, també: «ahir ahir» no és el text dictat.
 *  - Transformació: igualtat exacta amb alguna forma acceptada; si no, s'admet una errada de tecleig evident (`esErradaDeTecleig`).
 *  - Buits i resta: igualtat exacta després de normalitzar. Si el buit és un tros de paraula («guarda-___»), també val la paraula sencera. */
export function avaluar(item: Item, resposta: string | number | null): Avaluacio {
  if (Array.isArray(item.opcions)) {
    const idx = typeof resposta === 'number' ? resposta : item.opcions.findIndex((o) => normalitzar(o) === normalitzar(String(resposta ?? '')));
    const ok = idx === item.resposta;
    return { correcte: ok, esperada: [item.opcions[item.resposta as number]] };
  }
  if (item.tipus === 'dictat') {
    const objectiu = item.text ?? '';
    const escrit = String(resposta ?? '');
    const detall = alinearParaules(objectiu, escrit, { tolerancia: 0 });
    const ok = detall.filter((d) => d.ok).length;
    const falten = detall.length - ok;
    const sobren = Math.max(0, paraulesDe(escrit, true).length - ok - falten); // les que no substitueixen cap paraula que falta
    const correcte = ok === detall.length && detall.length > 0 && !sobren;
    const quasi = !correcte && !sobren && detall.length > 0 && alinearParaules(objectiu, escrit, { tolerancia: 0, ignorarAccents: true }).every((d) => d.ok);
    return { correcte, esperada: [objectiu], detall, precisio: detall.length ? ok / (detall.length + sobren) : 0, errades: falten + sobren, quasi };
  }
  const acceptades = ([] as string[]).concat(item.resposta as string | string[]).concat(item.variants ?? []);
  const r = normalitzar(String(resposta ?? ''));
  let ok = acceptades.some((a) => normalitzar(a) === r);
  if (!ok && r && item.tipus === 'buits') {
    const tros = item.enunciat?.match(/[^\s«»"()]*___[^\s«»"()]*/)?.[0] ?? '___';
    if (tros !== '___') ok = acceptades.some((a) => normalitzar(tros.replace('___', a)) === r || (tros.includes('-___') && `-${normalitzar(a)}` === r) || (tros.includes('___-') && `${normalitzar(a)}-` === r));
  }
  if (!ok && item.tipus === 'transformacio') ok = acceptades.some((a) => igualsAmbTolerancia(normalitzar(a), r));
  const quasi = !ok && acceptades.some((a) => senseAccents(normalitzar(a)) === senseAccents(r));
  return { correcte: ok, esperada: acceptades, quasi };
}

/** Errada de tecleig evident en una paraula de més de 8 lletres: s'ha menjat o s'ha repetit una «a», «e» o «o» sense accent abans de les dues
 *  últimes lletres («comunicrà» per «comunicarà»). Res més: canviar una lletra o tocar la terminació és una altra forma del verb
 *  («comunicaré»), i una consonant de menys és una falta d'ortografia («necesita»), que és el que s'avalua. */
export function esErradaDeTecleig(a: string, b: string, minLletres = 8): boolean {
  const [llarga, curta] = a.length > b.length ? [a, b] : [b, a];
  if (llarga.length - curta.length !== 1 || curta.length <= minLletres) return false;
  let i = 0;
  while (i < curta.length && llarga[i] === curta[i]) i++;
  return llarga.slice(i + 1) === curta.slice(i) && 'aeo'.includes(llarga[i]) && i <= llarga.length - 3 && llarga[i] !== llarga[i - 1];
}

/** Dues frases són «iguals amb tolerància» si tenen les mateixes paraules i cada parella coincideix o només hi ha una errada de tecleig. */
export function igualsAmbTolerancia(a: string, b: string, minLletres = 8): boolean {
  const ta = a.split(/\s+/).filter(Boolean), tb = b.split(/\s+/).filter(Boolean);
  return ta.length === tb.length && ta.every((x, i) => x === tb[i] || esErradaDeTecleig(x, tb[i], minLletres));
}

/** Paraules d'un text ja normalitzades. `exacte` (dictat): la l·l i el guionet formen part de la paraula. Sense (reconeixement de veu): el
 *  reconeixedor no els escriu, de manera que no compten. */
export function paraulesDe(s: string, exacte = false): string[] {
  const n = normalitzar(s);
  return exacte
    ? n.replace(/[^\p{L}\p{N}'· -]/gu, ' ').split(/\s+/).map((x) => x.replace(/^-+|-+$/g, '')).filter((x) => /[\p{L}\p{N}]/u.test(x))
    : n.replace(/[^\p{L}\p{N}' -]/gu, '').split(/[\s-]+/).filter(Boolean);
}

/** Alineament per paraules (LCS) entre l'objectiu i el que s'ha escrit o reconegut. Per defecte (alineació de l'ASR a l'oral) tolera una
 *  lletra de diferència en paraules de més de 5 lletres; el dictat passa `tolerancia: 0`. */
export function alinearParaules(objectiu: string, escrit: string, opcions: OpcionsAlineament = {}): { paraula: string; ok: boolean }[] {
  const { tolerancia = 1, minLletres = 5, ignorarAccents = false } = opcions;
  const prep = (s: string) => (ignorarAccents ? senseAccents(s) : s);
  const a = paraulesDe(objectiu, tolerancia === 0), b = paraulesDe(escrit, tolerancia === 0);
  const igual = (x: string, y: string) => { const px = prep(x), py = prep(y); return px === py || (tolerancia > 0 && px.length > minLletres && levenshtein(px, py) <= tolerancia); };
  const n = a.length, m = b.length;
  const L: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = igual(a[i], b[j]) ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  const res: { paraula: string; ok: boolean }[] = [];
  let i = 0, j = 0;
  while (i < n) {
    if (j < m && igual(a[i], b[j])) { res.push({ paraula: a[i], ok: true }); i++; j++; }
    else if (j < m && L[i + 1][j] < L[i][j + 1]) j++;
    else { res.push({ paraula: a[i], ok: false }); i++; }
  }
  return res;
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** Enunciat amb el buit substituït per la resposta (per mostrar la frase correcta). */
export const ompleBuit = (enunciat: string, resposta: string) => enunciat.replace('___', resposta);

/** Ordre pseudoaleatori estable per dia (perquè les sessions no repeteixin l'ordre però siguin reproduïbles). */
export function barrejar<T>(arr: T[], llavor: string): T[] {
  let h = 2166136261;
  for (const c of llavor) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
