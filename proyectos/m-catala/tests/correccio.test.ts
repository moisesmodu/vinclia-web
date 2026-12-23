// Part comprovable del corrector: còpia, topalls, fusió d'errors i lectura de la resposta del model. Les notes del model es comproven amb
// `npm run provar-corrector`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import tascaJson from './redaccions/tasca-c1.json';
import type { Tasca } from '../lib/tipos';
import type { ErrorText } from '../lib/correccio/regles';
import { avisosEncarrec, detectarCopia, fusionar, limitarCriteris, notaExamen, sostreDe } from '../lib/correccio/puntuacio';
import { TASQUES_DIAGNOSTIC } from '../lib/correccio/tasques-diagnostic';
import { ESQUEMA, encarrec, llegirAvaluacio } from '../lib/correccio/rubrica';

const tasca = tascaJson as unknown as Tasca;
const casos = Object.fromEntries((JSON.parse(fs.readFileSync('tests/redaccions/c1.json', 'utf8')) as { id: string; text: string }[]).map((c) => [c.id, c.text]));
const tot = (n: number) => ({ adequacio: { nota: n }, coherencia: { nota: n }, correccio: { nota: n }, riquesa: { nota: n } });
const tipus = (text: string, tema?: 'si' | 'parcial' | 'no') => avisosEncarrec(text, tasca, tema).map((a) => a.tipus);

test('còpia: reformular les fonts i citar-ne dades no és copiar; enganxar-les, sí', () => {
  assert.ok(detectarCopia(casos.bo, tasca).percent < 15);
  assert.ok(detectarCopia(casos.fluix, tasca).percent < 15);
  assert.equal(detectarCopia(casos.copiat, tasca).percent, 100);
  assert.equal(detectarCopia(casos.copiat.toUpperCase().replace(/'/g, '’'), tasca).percent, 100);
  assert.equal(detectarCopia(casos.bo, null).percent, 0);
});

test('un text copiat o fora de tema no pot aprovar encara que el model li posi tot deus', () => {
  for (const [text, tema] of [[casos.copiat, 'si'], [casos['fora-de-tema'], 'no']] as const) {
    const avisos = avisosEncarrec(text, tasca, tema);
    const n = notaExamen('C1', limitarCriteris(tot(10), avisos), sostreDe(avisos));
    assert.ok(n.percent <= 30 && n.punts < n.max * 0.63, JSON.stringify(n));
  }
});

test('un text bo no porta avisos i arriba al màxim', () => {
  assert.deepEqual(tipus(casos.bo, 'si'), []);
  assert.deepEqual(notaExamen('C1', tot(10)), { punts: 50, max: 50, percent: 100, minim: 63 });
  assert.deepEqual(notaExamen('B1', tot(6)), { punts: 6, max: 10, percent: 60, minim: 60 });
});

test('extensió: molt curt no aprova; una mica curt o llarg, només avís', () => {
  const n = (k: number) => Array.from({ length: k }, (_, i) => `mot${i}`).join(' ');
  assert.ok(sostreDe(avisosEncarrec(n(100), tasca, 'si')) < 62.5);
  assert.equal(sostreDe(avisosEncarrec(n(190), tasca, 'si')), 100);
  assert.deepEqual(tipus(n(190), 'si'), ['curt']);
  assert.deepEqual(tipus(n(250), 'si'), []);
  assert.deepEqual(tipus(n(400), 'si'), ['llarg']);
});

test('fusionar: cap solapament i mana la llista més segura', () => {
  const e = (offset: number, length: number, origen: 'regles' | 'lt') => ({ offset, length, fragment: '', forma: '', regla: '', missatge: { ca: '', es: '' }, segur: true, origen }) as ErrorText;
  const r = fusionar([e(0, 6, 'regles'), e(0, 12, 'regles'), e(20, 3, 'regles')], [e(5, 10, 'lt'), e(30, 4, 'lt')]);
  assert.deepEqual(r.map((x) => [x.offset, x.length]), [[0, 12], [20, 3], [30, 4]]);
});

test('resposta del model: sense totes les notes o sense tema no hi ha avaluació; els fragments han de ser al text', () => {
  const c = (nota: unknown) => ({ nota, comentari: 'x' });
  const bona = { tema: { resposta: 'si', motiu: '' }, parts: [], criteris: { adequacio: c(7), coherencia: c(7), correccio: c(12), riquesa: c(7) }, errorsPrioritaris: [{ fragment: 'té que', forma: 'ha de', explicacio: '', regla: 'cap' }, { fragment: 'inventat', forma: 'x', explicacio: '', regla: 'cap' }], possibles: [], resum: 'r', reescriptura: '' };
  const a = llegirAvaluacio(JSON.stringify(bona), 'Ell té que venir');
  assert.equal(a?.criteris.correccio.nota, 10);
  assert.deepEqual(a?.errorsPrioritaris, [{ fragment: 'té que', forma: 'ha de', explicacio: '', regla: undefined }]);
  assert.equal(llegirAvaluacio(JSON.stringify({ ...bona, criteris: { ...bona.criteris, riquesa: {} } }), ''), null);
  assert.equal(llegirAvaluacio(JSON.stringify({ ...bona, tema: {} }), ''), null);
  assert.equal(llegirAvaluacio('no és json', ''), null);
});

test("l'encàrrec porta les tres fonts, i l'esquema és tancat a tots els nivells", () => {
  const p = encarrec('C1', tasca, casos.bo, [], 'es');
  for (const f of tasca.fonts!) assert.ok(p.includes(f.text));
  assert.match(p, /en castellà/);
  const mira = (o: any) => { if (o?.type === 'object') { assert.equal(o.additionalProperties, false); assert.deepEqual(o.required, Object.keys(o.properties)); Object.values(o.properties).forEach(mira); } if (o?.items) mira(o.items); };
  mira(ESQUEMA);
});

test('C1: els punts s\'arrodoneixen avall i no diuen «aprovat» per sota de 31,5 de 50', () => {
  for (let c = 0; c <= 10; c += 0.5) for (let k = 0; k <= 10; k += 0.5) {
    const n = notaExamen('C1', { ...tot(c), correccio: { nota: k } });
    const real = ((c * 3 + k * 1.5) / 4.5) * 5;
    assert.ok(n.punts <= real + 1e-6 && (n.punts >= 31.5) === (real >= 31.5 - 1e-6), `${c}/${k}: ${n.punts} de ${real}`);
  }
});

test('encàrrec: a la síntesi es demana cobrir els punts i no copiar, sense tesi; a l\'argumentatiu, sí', () => {
  const p = (tipus: Tasca['tipus']) => encarrec('C1', { ...tasca, tipus }, casos.bo, [], 'ca').match(/<tipus_de_tasca>([\s\S]*?)<\/tipus_de_tasca>/)?.[1] ?? '';
  assert.match(p('sintesi'), /cobrir els punts/); assert.match(p('sintesi'), /No demanis t/);
  assert.match(p('argumentatiu-3-fonts'), /posició/);
  assert.notEqual(p('missatge'), '');
});

test('tasques del diagnòstic: n\'hi ha per a cada nivell actiu i són curtes', () => {
  for (const n of ['b1', 'b2', 'c1']) { const t = TASQUES_DIAGNOSTIC[`diag-${n}`]; assert.ok(t, n); assert.ok(t.paraulesMax <= 150, `${n}: ${t.paraulesMax}`); }
});
