// Avisos d'inscripció. Cap correu real: l'enviament, la base i l'espera són simulats.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import convJson from '../config/convocatories.json';
import { avisosPendents, enviarAvisos, textAvis, type Eines, type FilaAlerta } from '../lib/alertes';
import type { ResultatCorreu } from '../lib/correo';
import type { Convocatoria } from '../lib/tipos';

const conv = (x: object = {}) => ({ id: 'dpl-c1', organisme: 'dpl', nivell: 'C1', nom: { ca: 'DPL · prova de C1 2027', es: 'DPL · prueba de C1 2027' }, inscripcio: { inici: '2027-01-12', fi: '2027-01-29' }, prova: '2027-05-08', taxa: 57.45, taxaNota: { ca: 'Nota ca.', es: 'Nota es.' }, verificat: true, url: 'https://exemple.cat', ...x }) as unknown as Convocatoria;
const fila = (x: Partial<FilaAlerta> = {}): FilaAlerta => ({ email: 'a@prova.test', nivell: 'C1', idioma: 'ca', avisos: [], ...x });

/** Base i correu en memòria. `respostes`: resultat de cada enviament, en ordre (després, 'enviat'). */
function simulador(files: FilaAlerta[], respostes: ResultatCorreu[] = []) {
  const enviats: { para: string; assumpte: string; text: string; clau: string }[] = [];
  const eines: Eines = {
    reservar: async (email, claus) => { let n = 0; for (const f of files) if (f.email === email && !claus.some((k) => f.avisos.includes(k))) { f.avisos = [...f.avisos, ...claus]; n++; } return n > 0; },
    alliberar: async (email, claus) => { for (const f of files) if (f.email === email) f.avisos = f.avisos.filter((k) => !claus.includes(k)); },
    enviar: async (para, assumpte, text, clau) => { enviats.push({ para, assumpte, text, clau }); return respostes.shift() ?? 'enviat'; },
    baixa: (e) => `https://aprova.test/baixa?e=${e}`,
    esperar: async () => {},
  };
  return { eines, enviats };
}

test('un correu en obrir i un altre 7 dies abans de tancar, cap més, encara que el cron passi cada dia (i dues vegades)', async () => {
  const files = [fila()]; const { eines, enviats } = simulador(files); const quan: string[] = [];
  for (let d = 1; d <= 31; d++) for (let k = 0; k < 2; k++) {
    const avui = `2027-01-${String(d).padStart(2, '0')}`; const abans = enviats.length;
    await enviarAvisos(files, [conv()], avui, eines);
    if (enviats.length > abans) quan.push(avui);
  }
  assert.deepEqual(quan, ['2027-01-12', '2027-01-22']);
  assert.match(enviats[0].assumpte, /^Inscripció oberta/); assert.match(enviats[1].assumpte, /^Queden 7 dies/);
});

test('inscripció de 7 dies o menys: un sol correu, que ja diu quan s\'acaba', async () => {
  const files = [fila()]; const { eines, enviats } = simulador(files); const c = [conv({ inscripcio: { inici: '2027-01-12', fi: '2027-01-19' } })];
  for (let d = 10; d <= 21; d++) await enviarAvisos(files, c, `2027-01-${d}`, eines);
  assert.equal(enviats.length, 1);
  assert.match(enviats[0].text, /Últim dia per inscriure't: 19 de gener/);
  assert.deepEqual(files[0].avisos, ['dpl-c1:oberta', 'dpl-c1:tanca']);
});

test('sense verificar, amb dates estimades, d\'un altre nivell o fora de termini: res', () => {
  const p = (c: object, avui = '2027-01-15', f = fila()) => avisosPendents([f], [conv(c)], avui).length;
  assert.equal(p({}), 1);
  assert.equal(p({ verificat: false }), 0);
  assert.equal(p({ verificat: undefined }), 0);
  assert.equal(p({ inscripcio: { inici: '2027-01-12', fi: '2027-01-29', estimada: true } }), 0);
  assert.equal(p({ inscripcio: undefined }), 0);
  assert.equal(p({ inscripcio: { inici: '2027-01', fi: '2027-02' } }), 0);
  assert.equal(p({}, '2027-01-11'), 0);
  assert.equal(p({}, '2027-01-30'), 0);
  assert.equal(p({}, '2027-01-15', fila({ nivell: 'B2' })), 0);
  assert.equal(p({ nivells: ['B2', 'C1'] }, '2027-01-15', fila({ nivell: 'B2' })), 1);
});

test('amb les convocatòries d\'avui només surt la de les EOI que està verificada', () => {
  const files = ['B1', 'B2', 'C1', 'C2'].map((nivell) => fila({ nivell, email: `${nivell}@prova.test` }));
  const avisos = Array.from({ length: 200 }, (_, i) => new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10)).flatMap((d) => avisosPendents(files, convJson.convocatories as unknown as Convocatoria[], d));
  for (const a of avisos) assert.ok(a.conv.verificat && !a.conv.inscripcio!.estimada);
});

test('qui té alerta de dos nivells rep un sol correu per convocatòria, també si la segona alerta és posterior', async () => {
  const files = [fila({ nivell: 'B2' }), fila({ nivell: 'C1' })]; const { eines, enviats } = simulador(files); const c = [conv({ nivells: ['B2', 'C1'] })];
  await enviarAvisos(files, c, '2027-01-13', eines);
  files.push(fila({ nivell: 'C1' }));
  await enviarAvisos(files, c, '2027-01-14', eines);
  assert.equal(enviats.length, 1);
});

test('rebutjat: es torna a provar l\'endemà; dubtós: mateixa clau d\'idempotència i no es repeteix mai', async () => {
  const a = [fila()]; const s1 = simulador(a, ['rebutjat']);
  assert.equal((await enviarAvisos(a, [conv()], '2027-01-12', s1.eines)).rebutjats, 1);
  assert.deepEqual(a[0].avisos, []);
  assert.equal((await enviarAvisos(a, [conv()], '2027-01-13', s1.eines)).enviats, 1);
  const b = [fila()]; const s2 = simulador(b, ['dubtos', 'rebutjat']);
  assert.equal((await enviarAvisos(b, [conv()], '2027-01-12', s2.eines)).dubtosos, 1);
  assert.equal(s2.enviats[0].clau, s2.enviats[1].clau);
  assert.equal((await enviarAvisos(b, [conv()], '2027-01-13', s2.eines)).pendents, 0);
  const c = [fila()]; const s3 = simulador(c, ['limit', 'limit']);
  await enviarAvisos(c, [conv()], '2027-01-12', s3.eines);
  assert.deepEqual(c[0].avisos, []);
});

test('dues execucions alhora no dupliquen, i amb Resend caigut s\'atura als 3 dubtosos', async () => {
  const files = [fila()]; const { eines, enviats } = simulador(files); const copia = structuredClone(files);
  await Promise.all([enviarAvisos(copia, [conv()], '2027-01-12', eines), enviarAvisos(copia, [conv()], '2027-01-12', eines)]);
  assert.equal(enviats.length, 1);
  const molts = Array.from({ length: 10 }, (_, i) => fila({ email: `${i}@prova.test` })); const caigut = simulador(molts, Array(40).fill('dubtos'));
  const r = await enviarAvisos(molts, [conv()], '2027-01-12', caigut.eines);
  assert.equal(r.dubtosos, 3);
  assert.equal(molts.filter((f) => !f.avisos.length).length, 7);
});

test('text en l\'idioma de la persona, amb dates, taxa, enllaç oficial i baixa', () => {
  const t = (idioma: string, avui: string) => { const [a] = avisosPendents([fila({ idioma, avisos: avui > '2027-01-20' ? ['dpl-c1:oberta'] : [] })], [conv()], avui); return textAvis(a, avui, 'https://baixa'); };
  const es = t('es', '2027-01-12');
  assert.equal(es.assumpte, 'Inscripción abierta: DPL · prueba de C1 2027');
  for (const x of ['29 de enero', '8 de mayo', '57,45 €', 'Nota es.', 'https://exemple.cat', 'https://baixa']) assert.ok(es.text.includes(x), x);
  assert.equal(t('ca', '2027-01-28').assumpte, "Queda 1 dia per inscriure't: DPL · prova de C1 2027");
  assert.match(t('es', '2027-01-29').assumpte, /^Hoy es el último día para inscribirte/);
});
