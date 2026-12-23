// Pagaments contra una base de dades de proves i un Stripe simulat. Ús: npm run test:pagaments (cal PROVA_DATABASE_URL, una base buida).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type Stripe from 'stripe';

const url = process.env.PROVA_DATABASE_URL;
if (!url || !/@(127\.0\.0\.1|localhost)[:/]/.test(url)) { console.error('Cal PROVA_DATABASE_URL i ha de ser local: aquestes proves esborren usuaris.'); process.exit(2); }
Object.assign(process.env, { DATABASE_URL: url, DATABASE_URL_UNPOOLED: url, STRIPE_TEST_SECRET_KEY: 'sk_test_fals', STRIPE_MODO: 'prueba', STRIPE_API_HOST: '127.0.0.1', RESEND_API_KEY: '' });

const DIA = 864e5;
const ara = Math.floor(Date.now() / 1000);
const objectes: Record<string, Record<string, unknown>> = {};
const cancellades: string[] = [];
const fals = http.createServer((req, res) => {
  const id = req.url!.split('?')[0].split('/').pop()!;
  const o = objectes[id];
  if (req.method === 'DELETE' && o) { cancellades.push(id); Object.assign(o, { status: 'canceled', ended_at: ara }); }
  res.writeHead(o ? 200 : 404, { 'content-type': 'application/json' });
  res.end(JSON.stringify(o ?? { error: { type: 'invalid_request_error', code: 'resource_missing', message: 'no hi és' } }));
});

type Pagos = typeof import('../../lib/pagos'); type Auth = typeof import('../../lib/auth'); type Db = typeof import('../../lib/db');
let pagos: Pagos, auth: Auth, db: Db['db'];
before(async () => {
  await new Promise<void>((ok) => fals.listen(0, '127.0.0.1', ok));
  process.env.STRIPE_API_PORT = String((fals.address() as { port: number }).port);
  pagos = await import('../../lib/pagos'); auth = await import('../../lib/auth'); ({ db } = await import('../../lib/db'));
  await db.usuari.deleteMany({ where: { email: { endsWith: '@prova.test' } } });
});
after(async () => { await db.$disconnect(); fals.close(); fals.closeAllConnections(); });

let n = 0;
const usuari = (provaFins: Date | null = null) => db.usuari.create({ data: { email: `u${++n}@prova.test`, hash: 'x', provaFins, stripeCustomerId: `cus_${n}` } });
const sessio = (id: string, usuariId: string, plan: string, extra: object) => (objectes[id] = { id, object: 'checkout.session', livemode: false, status: 'complete', created: ara, client_reference_id: usuariId, metadata: { usuariId, plan, proyecto: 'm-catala' }, amount_total: 2499, ...extra });
const passi = (id: string, usuariId: string) => sessio(id, usuariId, 'pase', { mode: 'payment', payment_status: 'paid', payment_intent: `pi_${id}` });
const subscripcio = (id: string, u: { id: string; stripeCustomerId: string | null }, extra: object = {}) => (objectes[id] = { id, object: 'subscription', status: 'active', customer: u.stripeCustomerId, created: ara, cancel_at_period_end: false, cancel_at: null, ended_at: null, metadata: { usuariId: u.id, plan: 'mensual', proyecto: 'm-catala' }, items: { data: [{ current_period_end: ara + 30 * 86400 }] }, ...extra });
const llegir = (id: string) => db.usuari.findUniqueOrThrow({ where: { id } });
const dies = (d: Date | null) => Math.round((d!.getTime() - Date.now()) / DIA);
const carrec = (x: object) => ({ created: ara, ...x }) as unknown as Stripe.Charge;

test('passi: tornada i webhook alhora sumen els dies una sola vegada, a partir de la prova gratuïta', async () => {
  const u = await usuari(new Date(Date.now() + 5 * DIA));
  passi('cs_p1', u.id);
  await Promise.all([1, 2, 3, 4].map(() => pagos.aplicarSessio('cs_p1')));
  const v = await llegir(u.id);
  assert.equal(dies(v.passiFins), 97);
  assert.equal(auth.estatAcces(v).tipus, 'premium');
  passi('cs_p1b', u.id);
  await pagos.aplicarSessio('cs_p1b');
  assert.equal(dies((await llegir(u.id)).passiFins), 189, 'un segon passi se suma al primer');
});

test('passi: la devolució treu els seus dies, una sola vegada, i no toca la resta', async () => {
  const u = await usuari();
  passi('cs_d1', u.id); passi('cs_d2', u.id);
  await pagos.aplicarSessio('cs_d1'); await pagos.aplicarSessio('cs_d2');
  for (let i = 0; i < 2; i++) await pagos.anularCobrament(carrec({ payment_intent: 'pi_cs_d1', customer: u.stripeCustomerId }));
  assert.equal(dies((await llegir(u.id)).passiFins), 92);
  await pagos.anularCobrament(carrec({ payment_intent: 'pi_cs_d2' }));
  assert.equal(auth.esPremium(await llegir(u.id)), false);
});

test('no s\'aplica res sense pagar, d\'un altre producte o d\'un altre mode', async () => {
  const u = await usuari();
  Object.assign(passi('cs_x1', u.id), { payment_status: 'unpaid' });
  Object.assign(passi('cs_x2', u.id), { metadata: { usuariId: u.id, plan: 'pase', proyecto: 'altre' } });
  Object.assign(passi('cs_x3', u.id), { livemode: true });
  for (const id of ['cs_x1', 'cs_x2', 'cs_x3']) assert.equal(await pagos.aplicarSessio(id), null);
  assert.equal((await llegir(u.id)).passiFins, null);
});

test('subscripció: s\'activa, conviu amb el passi i la final d\'una d\'antiga no tapa la nova', async () => {
  const u = await usuari();
  passi('cs_s0', u.id); await pagos.aplicarSessio('cs_s0');
  sessio('cs_s1', u.id, 'mensual', { mode: 'subscription', subscription: subscripcio('sub_nova', u) });
  await pagos.aplicarSessio('cs_s1');
  let v = await llegir(u.id);
  assert.equal(pagos.subscripcioViva(v), true); assert.equal(dies(v.passiFins), 92); assert.equal(v.pla, 'mensual');
  await pagos.guardarSubscripcio(subscripcio('sub_vella', u, { status: 'canceled', ended_at: ara }) as unknown as Stripe.Subscription, u.id);
  v = await llegir(u.id);
  assert.equal(v.subscripcioId, 'sub_nova'); assert.equal(v.subscripcioEstat, 'active');
});

test('subscripció: la devolució la cancel·la a Stripe i talla l\'accés; si ja era d\'abans, no', async () => {
  const u = await usuari();
  await pagos.guardarSubscripcio(subscripcio('sub_dev', u) as unknown as Stripe.Subscription, u.id);
  await pagos.anularCobrament(carrec({ customer: u.stripeCustomerId, created: ara - 40 * 86400 }));
  assert.deepEqual(cancellades, []);
  await pagos.anularCobrament(carrec({ customer: u.stripeCustomerId }));
  assert.deepEqual(cancellades, ['sub_dev']);
  assert.equal(auth.esPremium(await llegir(u.id)), false);
});

test('cancel·lar al final del període manté l\'accés fins llavors', async () => {
  const u = await usuari();
  await pagos.guardarSubscripcio(subscripcio('sub_fi', u, { cancel_at_period_end: true }) as unknown as Stripe.Subscription, u.id);
  const v = await llegir(u.id);
  assert.equal(v.cancelaAlFinal, true); assert.equal(auth.esPremium(v), true);
});

test('sincronitzar: una subscripció acabada no es torna a preguntar a Stripe, i una que no hi és no es pregunta a cada pàgina', async () => {
  const u = await usuari();
  await db.usuari.update({ where: { id: u.id }, data: { subscripcioId: 'sub_perduda', subscripcioEstat: 'canceled', subscripcioFins: new Date(Date.now() - DIA), sincronitzat: null } });
  assert.equal((await pagos.sincronitzarSiCal(await llegir(u.id))).sincronitzat, null);
  await db.usuari.update({ where: { id: u.id }, data: { subscripcioEstat: 'active' } });
  assert.ok((await pagos.sincronitzarSiCal(await llegir(u.id))).sincronitzat);
  // Renovada mentre no hi havia webhook: la data nova arriba i l'accés no es talla.
  const v = await usuari();
  subscripcio('sub_renovada', v);
  await db.usuari.update({ where: { id: v.id }, data: { subscripcioId: 'sub_renovada', subscripcioEstat: 'active', subscripcioFins: new Date(Date.now() - DIA), sincronitzat: new Date() } });
  assert.equal(auth.esPremium(await pagos.sincronitzarSiCal(await llegir(v.id))), true);
});
