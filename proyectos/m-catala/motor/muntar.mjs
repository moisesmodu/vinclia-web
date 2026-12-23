// Muntatge dels simulacres amb l'estructura oficial (config/examens.json) i barreja de les opcions. Funcions pures i deterministes:
// les fa servir motor/compilar.mjs i les comprova tests/simulacres.test.ts.

/** Generador pseudoaleatori determinista (mulberry32): la mateixa llavor dona sempre el mateix banc. */
export function rng(seedStr) { let h = 1779033703 ^ seedStr.length; for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } let a = h >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const barajar = (arr, r) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Opcions on l'ordre forma part de l'enunciat: no es barregen. */
const ORDRE_FIX = /\b(?:anteriors|totes les respostes|cap de les respostes|[abcd]\))/i;

/** Barreja les opcions amb llavor fixa per id i reajusta l'índex de la resposta. Al contingut, la bona és gairebé sempre la primera (a B1,
 *  tots els ítems): sense això, respondre sempre «a» aprova el diagnòstic, la pràctica i els simulacres. */
export function barrejarOpcions(x, clau = x.id) {
  if (!Array.isArray(x.opcions) || !Number.isInteger(x.resposta) || x.opcions.some((o) => ORDRE_FIX.test(String(o)))) return x;
  const ordre = barajar(x.opcions.map((_, i) => i), rng(`opcions-${clau}`));
  return { ...x, opcions: ordre.map((i) => x.opcions[i]), resposta: ordre.indexOf(x.resposta) };
}

const obert = (i) => !Array.isArray(i.opcions);
const de = (tipus, extra = () => true) => (i) => i.tipus === tipus && !i.exercici && extra(i);
const ex = (n) => (i) => i.exercici === n;

/** Blocs de l'àrea d'ús de la llengua: nombre d'ítems i, per ordre de preferència, què hi pot anar. Quan falten ítems del primer tipus
 *  s'agafen del següent (el més semblant).
 *  - C1: els 4 exercicis oficials (15 + 10 + 10 + 15). Els ítems amb `exercici` hi van directament.
 *  - B1: 32 ítems de completar buits (fragments, gramàtica i lèxic): manen els buits i el lèxic.
 *  - B2: 40 ítems. L'oficial en té 77 en 6 exercicis: el simulacre surt amb `complet: false` i la xifra oficial a `oficial.us`. */
export const BLOCS = {
  B1: [
    { q: 16, tria: [de('buits'), de('transformacio')] },
    { q: 4, tria: [de('castellanismes')] },
    { q: 2, tria: [de('transformacio'), de('buits')] },
    { q: 10, tria: [de('lexic'), de('castellanismes')] },
  ],
  B2: [
    { q: 18, tria: [de('buits')] },
    { q: 6, tria: [de('transformacio')] },
    { q: 8, tria: [de('castellanismes'), de('lexic')] },
    { q: 8, tria: [de('lexic'), de('castellanismes')] },
  ],
  C1: [
    { q: 15, tria: [ex(1), de('buits', obert), de('buits'), de('transformacio')] },
    { q: 10, tria: [ex(2), de('buits', (i) => !obert(i)), de('castellanismes')] },
    { q: 10, tria: [ex(3), de('lexic'), de('castellanismes')] },
    { q: 15, tria: [ex(4), de('lexic'), de('castellanismes')] },
  ],
};
export const totalUs = (nivell) => BLOCS[nivell].reduce((s, b) => s + b.q, 0);

/** Reparteix els ítems entre `n` simulacres: primer els no usats, per torns (cap simulacre s'endú tots els bons), i només quan s'han acabat
 *  repeteix els menys usats. Mai dues vegades el mateix ítem dins d'un simulacre. */
export function repartirUs(nivell, items, n, usats = []) {
  const blocs = BLOCS[nivell];
  const pool = barajar(items.filter((i) => i.nivell === nivell && i.area === 'us' && i.tipus !== 'dictat').sort((a, b) => a.id.localeCompare(b.id)), rng(`${nivell}-us`));
  const usos = new Map(usats.map((id) => [id, 1]));
  const res = Array.from({ length: n }, () => blocs.map(() => []));
  const conte = (s, id) => s.some((b) => b.includes(id));
  const omplir = (candidat) => {
    for (;;) {
      let posats = 0;
      for (let b = 0; b < blocs.length; b++) for (let s = 0; s < n; s++) {
        if (res[s][b].length >= blocs[b].q) continue;
        const id = candidat(res[s], blocs[b]);
        if (id) { res[s][b].push(id); usos.set(id, (usos.get(id) ?? 0) + 1); posats++; }
      }
      if (!posats) return;
    }
  };
  const nivells = Math.max(...blocs.map((b) => b.tria.length));
  for (let k = 0; k < nivells; k++) omplir((s, b) => b.tria[k] && pool.find((i) => !usos.has(i.id) && b.tria[k](i))?.id);
  omplir(() => pool.find((i) => !usos.has(i.id))?.id); // no queda res de semblant: qualsevol ítem nou val més que un de repetit
  omplir((s, b) => { // banc exhaurit: el menys usat, i a igualtat, el més semblant
    const l = pool.filter((i) => !conte(s, i.id)).map((i) => { const p = b.tria.findIndex((f) => f(i)); return { id: i.id, u: usos.get(i.id) ?? 0, p: p < 0 ? 99 : p }; });
    return l.sort((x, y) => x.u - y.u || x.p - y.p)[0]?.id;
  });
  return res.map((s) => s.flat());
}

/** Textos de comprensió per a `n` simulacres: tants com calgui per acostar-se al nombre oficial de preguntes, però sense que tots els
 *  simulacres acabin amb els mateixos (com a mínim `minim` textos). Es trien els menys usats i s'eviten les parelles ja vistes. */
export function repartirTextos(nivell, area, textos, n, preguntesOficials, minim) {
  const pool = barajar(textos.filter((t) => t.nivell === nivell && t.area === area).sort((a, b) => a.id.localeCompare(b.id)), rng(`${nivell}-${area}`));
  if (!pool.length) return Array.from({ length: n }, () => []);
  const mitjana = pool.reduce((s, t) => s + t.preguntes.length, 0) / pool.length;
  const k = Math.min(pool.length, Math.round(preguntesOficials / mitjana), Math.max(minim, Math.floor(pool.length / n)));
  const usos = new Map(pool.map((t) => [t.id, 0]));
  const parelles = new Map();
  const vist = (a, b) => parelles.get([a, b].sort().join('|')) ?? 0;
  return Array.from({ length: n }, () => {
    const tria = [];
    while (tria.length < k) {
      const c = pool.filter((t) => !tria.includes(t.id)).map((t) => ({ id: t.id, u: usos.get(t.id), p: tria.reduce((s, x) => s + vist(x, t.id), 0) })).sort((x, y) => x.u - y.u || x.p - y.p)[0].id;
      for (const x of tria) parelles.set([x, c].sort().join('|'), vist(x, c) + 1);
      usos.set(c, usos.get(c) + 1); tria.push(c);
    }
    return tria;
  });
}

/** Tasques escrites: cada posició demana un tipus (o una de diverses). `tipus` és l'oficial; `mentrestant`, el que s'hi posa si encara no n'hi
 *  ha cap (el simulacre queda `complet: false`). */
export const TASQUES = {
  B1: [{ tipus: ['missatge'], mentrestant: ['correu'] }],
  B2: [{ tipus: ['carta-personal'], mentrestant: ['correu'] }, { tipus: ['argumentatiu', 'text-descriptiu', 'carta-formal'], mentrestant: ['text-informatiu'] }],
  C1: [{ tipus: ['sintesi'], mentrestant: [] }, { tipus: ['argumentatiu-3-fonts'], mentrestant: [] }],
};
export function triarTasques(nivell, tasques, n) {
  const del = (tipus) => barajar(tasques.filter((t) => t.nivell === nivell && tipus.includes(t.tipus)).sort((a, b) => a.id.localeCompare(b.id)), rng(`${nivell}-tasques-${tipus.join('+')}`));
  let oficials = true;
  const ids = [];
  for (const p of TASQUES[nivell]) {
    let l = del(p.tipus);
    if (!l.length) { oficials = false; l = del(p.mentrestant); }
    if (l.length) ids.push(l[(n - 1) % l.length].id);
  }
  return { ids, oficials };
}

/** Simulacres generats d'un nivell. `fets`: els escrits a mà (no es toquen, i els seus ítems compten com a usats). */
export function muntarSimulacres(nivell, { examen, items, textos, tasques, fets = [] }) {
  const disponibles = items.filter((i) => i.nivell === nivell && i.area === 'us').length;
  const total = totalUs(nivell);
  const quants = Math.max(1, Math.min(3, Math.floor(disponibles / total)));
  const area = (id) => examen.arees.find((a) => a.id === id);
  const us = repartirUs(nivell, items, quants, fets.filter((s) => s.nivell === nivell).flatMap((s) => s.arees?.us?.items ?? []));
  const compr = [['co', 3], ['lectura', 2]].filter(([id]) => area(id)).map(([id, minim]) => [id, repartirTextos(nivell, id, textos, quants, area(id).items, minim)]);
  const preguntes = (ids) => ids.reduce((s, id) => s + (textos.find((t) => t.id === id)?.preguntes.length ?? 0), 0);
  const res = [];
  for (let n = 1; n <= quants; n++) {
    const id = `${nivell.toLowerCase()}-simulacre-${n}`;
    if (fets.some((s) => s.id === id)) continue;
    const { ids, oficials } = triarTasques(nivell, tasques, n);
    const arees = { us: { items: us[n - 1] }, escrit: ids.length === 1 && TASQUES[nivell].length === 1 ? { tasca: ids[0] } : { tasques: ids } };
    for (const [k, l] of compr) arees[k] = { textos: l[n - 1] };
    const oficial = { us: area('us').items, tasques: TASQUES[nivell].length, ...Object.fromEntries(compr.map(([k]) => [k, area(k).items])) };
    const inclou = { us: us[n - 1].length, tasques: ids.length, ...Object.fromEntries(compr.map(([k, l]) => [k, preguntes(l[n - 1])])) };
    // Un text de més o de menys no el fa incomplet: es demana el 85 % de les preguntes oficials de cada comprensió.
    const complet = inclou.us >= oficial.us && oficials && ids.length === TASQUES[nivell].length && compr.every(([k]) => inclou[k] >= 0.85 * oficial[k]);
    res.push({ id, nivell, nom: `Simulacre ${nivell} · model ${n}`, arees, complet, oficial, inclou, generat: true });
  }
  return res;
}
