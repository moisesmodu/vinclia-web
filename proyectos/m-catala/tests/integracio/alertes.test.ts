// El cron de les alertes contra una base de proves. Resend és simulat: `fetch` no surt mai de l'ordinador. Ús: npm run test:pagaments.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const url = process.env.PROVA_DATABASE_URL;
if (!url || !/@(127\.0\.0\.1|localhost)[:/]/.test(url)) { console.error('Cal PROVA_DATABASE_URL i ha de ser local.'); process.exit(2); }
Object.assign(process.env, { DATABASE_URL: url, DATABASE_URL_UNPOOLED: url, RESEND_API_KEY: 'fals', CRON_SECRET: 'secret-de-prova', AUTH_SECRET: process.env.AUTH_SECRET || 'secret-de-prova-de-mes-de-32-caracters' });

const correus: { to: string; subject: string; text: string }[] = []; let estat = 200;
globalThis.fetch = (async (u: unknown, o: { body: string }) => {
  assert.equal(String(u), 'https://api.resend.com/emails');
  const b = JSON.parse(o.body); if (estat === 200) correus.push({ to: b.to[0], subject: b.subject, text: b.text });
  return new Response('{}', { status: estat });
}) as unknown as typeof fetch;

let GET: (r: Request) => Promise<Response>, db: typeof import('../../lib/db')['db'];
const cron = async (clau = 'secret-de-prova') => (await GET(new Request('http://localhost/api/cron/prova', { headers: { authorization: `Bearer ${clau}` } })));
before(async () => {
  ({ GET } = await import('../../app/api/cron/prova/route')); ({ db } = await import('../../lib/db'));
  const { convocatories } = await import('../../lib/datos'); const { avuiISO, sumaDies } = await import('../../lib/motor/ratxa');
  const avui = avuiISO();
  convocatories.length = 0;
  convocatories.push({ id: 'prova-c1', organisme: 'dpl', nivell: 'C1', nom: { ca: 'Prova C1', es: 'Prueba C1' }, inscripcio: { inici: avui, fi: sumaDies(avui, 20) }, prova: sumaDies(avui, 90), verificat: true, url: 'https://exemple.cat' });
  await db.alerta.deleteMany({ where: { email: { endsWith: '@alertes.test' } } });
  await db.alerta.createMany({ data: [{ email: 'a@alertes.test', nivell: 'C1' }, { email: 'a@alertes.test', nivell: 'B2' }, { email: 'b@alertes.test', nivell: 'B1' }] });
});
after(async () => { await db.alerta.deleteMany({ where: { email: { endsWith: '@alertes.test' } } }); await db.$disconnect(); });

test('sense el secret no s\'envia res', async () => {
  assert.equal((await cron('un altre é')).status, 401);
  assert.equal(correus.length, 0);
});

test('rebutjat per Resend: l\'apunt es desfà a la base; després surt una sola vegada, també amb dos crons alhora', async () => {
  estat = 422; await cron();
  assert.deepEqual((await db.alerta.findMany({ where: { email: 'a@alertes.test' } })).map((x) => x.avisos), [[], []]);
  estat = 200; await Promise.all([cron(), cron()]); await cron();
  const meus = correus.filter((c) => c.to.endsWith('@alertes.test'));
  assert.deepEqual(meus.map((c) => [c.to, c.subject]), [['a@alertes.test', 'Inscripció oberta: Prova C1']]);
  assert.match(meus[0].text, /\/api\/alerta\/baixa\?e=a%40alertes\.test&t=/);
  assert.deepEqual((await db.alerta.findMany({ where: { email: 'a@alertes.test' } })).map((x) => x.avisos), [['prova-c1:oberta'], ['prova-c1:oberta']]);
});
