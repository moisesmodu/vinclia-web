// Composició dels simulacres (motor/muntar.mjs) amb l'estructura oficial de config/examens.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { barrejarOpcions, muntarSimulacres, totalUs } from '../motor/muntar.mjs';
import examensJson from '../config/examens.json';
import type { Examen, Item, Nivell, Simulacre, Tasca, TextCL } from '../lib/tipos';

const examens = examensJson.nivells as unknown as Record<Nivell, Examen>;
const llegir = <T,>(dir: string): T[] => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8')) as T | T[]) as T[];
const items = ['B1', 'B2', 'C1'].flatMap((n) => llegir<Item>(`contenido/items/${n}`));
const textos = llegir<TextCL>('contenido/textos'), tasques = llegir<Tasca>('contenido/tasques');
type Muntat = Omit<Simulacre, 'arees'> & { arees: Record<string, any>; oficial: Record<string, number>; inclou: Record<string, number> };
const munta = (n: Nivell, extra: object = {}) => muntarSimulacres(n, { examen: examens[n], items, textos, tasques, ...extra }) as unknown as Muntat[];
const fals = (n: Nivell, k: number, extra: object) => Array.from({ length: k }, (_, i) => ({ id: `${n}-${JSON.stringify(extra)}-${i}`, nivell: n, area: 'us', tipus: 'buits', opcions: ['a', 'b', 'c'], resposta: 0, dificultat: 0, ...extra }));

test('nombre d\'ítems: C1 50 i B1 32, com l\'oficial; B2 40, i el simulacre diu que l\'oficial en té 77', () => {
  assert.equal(totalUs('C1'), examens.C1.arees.find((a) => a.id === 'us')!.items);
  assert.equal(totalUs('B1'), examens.B1.arees.find((a) => a.id === 'us')!.items);
  for (const n of ['B1', 'B2', 'C1'] as const) for (const s of munta(n)) {
    assert.equal(s.arees.us.items.length, totalUs(n), s.id);
    assert.equal(new Set(s.arees.us.items).size, totalUs(n), `${s.id}: ítems repetits`);
  }
  for (const s of munta('B2')) assert.deepEqual([s.complet, s.oficial.us, s.inclou.us], [false, 77, 40]);
});

test('C1: 15 + 10 + 10 + 15 per exercici quan n\'hi ha prou, i dues tasques: síntesi i argumentatiu', () => {
  const exercicis = [15, 10, 10, 15].flatMap((q, i) => fals('C1', q, { exercici: i + 1 }));
  const farciment = fals('C1', 40, { tipus: 'lexic' });
  const t = [{ id: 't1', nivell: 'C1', tipus: 'sintesi' }, { id: 't2', nivell: 'C1', tipus: 'argumentatiu-3-fonts' }];
  const [s] = munta('C1', { items: [...farciment, ...exercicis], textos: [], tasques: t });
  const per = new Map(exercicis.map((i) => [i.id, (i as { exercici?: number }).exercici]));
  assert.deepEqual([1, 2, 3, 4].map((e) => s.arees.us.items.filter((id: string) => per.get(id) === e).length), [15, 10, 10, 15]);
  assert.deepEqual(s.arees.escrit.tasques, ['t1', 't2']);
  assert.equal(s.complet, true);
  assert.ok(!s.arees.lectura && !s.arees.co);
});

test('B1: una tasca, comprensió oral i cap àrea de lectura; B2: dues tasques de tipus diferents', () => {
  const tipus = new Map(tasques.map((t) => [t.id, t.tipus]));
  for (const s of munta('B1')) { assert.ok(s.arees.escrit.tasca); assert.ok(s.arees.co.textos.length); assert.equal(s.arees.lectura, undefined); }
  for (const s of munta('B2')) { const [a, b] = s.arees.escrit.tasques; assert.ok(a && b && tipus.get(a) !== tipus.get(b)); assert.ok(s.arees.lectura.textos.length); }
});

test('si falta contingut, es munta igual i surt com a incomplet', () => {
  for (const n of ['B1', 'B2', 'C1'] as const) {
    for (const s of munta(n, { tasques: [], textos: [] })) { assert.equal(s.complet, false); assert.equal(s.inclou.tasques, 0); }
    const pocs = munta(n, { items: items.filter((i) => i.nivell === n).slice(0, 12) });
    assert.ok(pocs.length === 1 && pocs[0].complet === false);
  }
});

test('barrejar opcions: la bona continua sent la bona, sempre surt igual i no cau sempre a la mateixa lletra', () => {
  const lletra = [0, 0, 0];
  for (const i of items.filter((x) => x.opcions?.length === 3)) {
    const b = barrejarOpcions(i);
    assert.equal(b.opcions[b.resposta], i.opcions![i.resposta as number], i.id);
    assert.deepEqual(b, barrejarOpcions(i));
    lletra[b.resposta]++;
  }
  const tot = lletra.reduce((s, x) => s + x, 0);
  assert.ok(lletra.every((x) => x > tot * 0.22 && x < tot * 0.45), lletra.join('/'));
  const fix = { id: 'x', opcions: ['u', 'dos', 'Cap de les respostes'], resposta: 0 };
  assert.equal(barrejarOpcions(fix), fix);
});
