// Fusió del progrés de dos dispositius (lib/estat-fusio.ts): la fan el navegador i el servidor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estatValid, fusionarEstats } from '../lib/estat-fusio';
import type { Estat } from '../lib/estat';

const targeta = (last_review: string | undefined, due: string, n: number) => ({ itemId: 'i1', punt: 'p', card: { due, last_review, state: 2 }, historial: Array.from({ length: n }, () => ({ data: due, correcte: true })) });
const estat = (x: object = {}) => estatValid({ v: 1, actualitzat: '2027-01-01T10:00:00.000Z', targetes: {}, respostes: [], quotes: { mes: '2027-01', correccions: 0, simulacres: 0, oralSegons: 0 }, ...x }) as Estat;

test('mana l\'última repassada, no el venciment més llunyà: una errada d\'avui no es perd', () => {
  const vella = estat({ targetes: { i1: targeta('2026-12-01T10:00:00Z', '2027-02-01T10:00:00Z', 5) } });
  const nova = estat({ targetes: { i1: targeta('2027-01-10T10:00:00Z', '2027-01-10T10:10:00Z', 6) } });
  for (const [a, b] of [[vella, nova], [nova, vella]]) assert.equal(fusionarEstats(a, b).targetes.i1.historial.length, 6);
});

test('dos dispositius: cap no esborra el que ha fet l\'altre, i fusionar dues vegades no duplica', () => {
  const a = estat({ actualitzat: '2027-01-02T10:00:00.000Z', respostes: [{ itemId: 'x', data: '2027-01-02T09:00:00Z' }], ratxa: { dies: ['2027-01-02'] }, targetes: { i1: targeta('2027-01-02T10:00:00Z', '2027-01-05T10:00:00Z', 1) } });
  const b = estat({ respostes: [{ itemId: 'y', data: '2027-01-01T09:00:00Z' }], ratxa: { dies: ['2027-01-01'] }, targetes: { i2: { ...targeta('2027-01-01T10:00:00Z', '2027-01-03T10:00:00Z', 1), itemId: 'i2' } } });
  const f = fusionarEstats(a, b);
  assert.deepEqual([f.respostes.length, f.ratxa.dies, Object.keys(f.targetes).sort()], [2, ['2027-01-01', '2027-01-02'], ['i1', 'i2']]);
  assert.deepEqual(fusionarEstats(f, b), f);
});

test('dades malformades: es rebutgen o es netegen, mai peten', () => {
  for (const x of [null, 3, 'a', []]) assert.equal(estatValid(x), null);
  const brut = estatValid({ respostes: 'no', sessions: [null, 3, {}], targetes: { a: null, b: { card: 3 } }, ratxa: { dies: [1], congelacions: { x: 'y' } }, quotes: null, actualitzat: 'ahir' })!;
  assert.deepEqual([brut.respostes, brut.sessions, brut.targetes, brut.ratxa.dies, brut.ratxa.congelacions], [[], [], {}, [], {}]);
  assert.doesNotThrow(() => fusionarEstats(brut, estat()));
  assert.doesNotThrow(() => fusionarEstats(estat(), brut));
});
