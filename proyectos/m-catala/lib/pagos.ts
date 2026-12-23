import 'server-only';
import Stripe from 'stripe';
import type { Prisma, Usuari } from '@prisma/client';
import { db } from './db';
import { enviarCorreo } from './correo';
import { urlBase } from './datos';
import pais from '@/config/paises/es.json';
import marca from '@/config/marca.json';

export type Plan = (typeof pais.planes)[number];
const PROYECTO = 'm-catala';
export /** El que veu qui paga: a la pàgina de pagament i al rebut. */
const NOMBRE_PLAN: Record<string, string> = { mensual: 'Premium mensual', anual: 'Premium anual', pase: 'Passi de convocatòria (3 mesos)', revisio: 'Revisió humana' };

/**
 * Cuenta de Stripe: Numi Mates (DESPLIEGUES.md §2). Se desarrolla con STRIPE_TEST_SECRET_KEY y se lanza con
 * STRIPE_SECRET_KEY poniendo STRIPE_MODO=real. Sin ninguna clave, "modo demo" (solo fuera de producción o con PAGO_DEMO=1).
 */
export function claveStripe(): string | undefined {
  const sk = process.env.STRIPE_SECRET_KEY;
  if (process.env.STRIPE_MODO === 'real') return process.env.STRIPE_LIVE_SECRET_KEY || (sk?.match(/^(sk|rk)_live_/) ? sk : undefined);
  return process.env.STRIPE_TEST_SECRET_KEY || (sk?.match(/^(sk|rk)_test_/) ? sk : undefined);
}

/** Modo demo (premium sin cobrar): siempre fuera de producción; en producción solo con PAGO_DEMO=1 **y** PAGO_DEMO_PERMES=1 (doble llave
 *  para que una variable heredada de las pruebas no regale premium). */
const demoPermes = () => process.env.NODE_ENV !== 'production' || (process.env.PAGO_DEMO === '1' && process.env.PAGO_DEMO_PERMES === '1');
export const modoPago = (): 'stripe' | 'demo' | 'off' => (claveStripe() ? 'stripe' : demoPermes() ? 'demo' : 'off');

export const esModoPrueba = () => !/^(sk|rk)_live_/.test(claveStripe() ?? '');

let _stripe: Stripe | null = null;
export function stripe(): Stripe {
  const clave = claveStripe();
  if (!clave) throw new Error('Falta la clave de Stripe (STRIPE_TEST_SECRET_KEY o STRIPE_SECRET_KEY con STRIPE_MODO=real)');
  if (!_stripe) {
    const host = process.env.STRIPE_API_HOST;
    // Detrás del proxy de las sesiones en la nube (HTTPS_PROXY + NODE_USE_ENV_PROXY=1) el cliente fetch respeta el proxy; en Vercel no hace falta.
    const viaProxy = !host && process.env.HTTPS_PROXY && process.env.NODE_USE_ENV_PROXY ? { httpClient: Stripe.createFetchHttpClient() } : {};
    _stripe = new Stripe(clave, { timeout: 20_000, maxNetworkRetries: 1, ...(host ? { host, port: Number(process.env.STRIPE_API_PORT || 12111), protocol: 'http' as const } : viaProxy) });
  }
  return _stripe;
}

export const planes = () => pais.planes.filter((p) => p.activo);
export const plan = (id: string) => planes().find((p) => p.id === id);

async function ajuste(clave: string): Promise<string | null> {
  return (await db.ajust.findUnique({ where: { clau: clave } }))?.valor ?? null;
}
async function guardarAjuste(clave: string, valor: string) {
  await db.ajust.upsert({ where: { clau: clave }, update: { valor }, create: { clau: clave, valor } });
}

/** Els ids de Stripe de proves no existeixen en real: cada mode desa els seus. */
const mode = () => (esModoPrueba() ? 'prova' : 'real');

export const lookupPrecio = (p: Plan) => `${PROYECTO}_${pais.codigo}_${p.id}_${p.importe}`;

/** Id del precio del plan. Idempotente: precio por lookup_key, producto por metadatos. Producto "Aprova · <Plan>". */
export async function precioStripe(p: Plan): Promise<string> {
  const env = process.env[`STRIPE_PRICE_${p.id.toUpperCase()}`];
  if (env) return env;
  const lookup = lookupPrecio(p);
  const clau = `precio:${mode()}:${lookup}`;
  const guardado = await ajuste(clau);
  if (guardado) return guardado;
  const s = stripe();
  const existentes = await s.prices.list({ lookup_keys: [lookup], active: true, limit: 1 });
  let id = existentes.data[0]?.id;
  if (!id) {
    const nombre = `${marca.nombre} · ${NOMBRE_PLAN[p.id] ?? p.id}`;
    let producto: string | undefined;
    try {
      producto = (await s.products.search({ query: `metadata['proyecto']:'${PROYECTO}' AND metadata['plan']:'${p.id}' AND active:'true'`, limit: 1 })).data[0]?.id;
    } catch {
      producto = (await s.products.list({ active: true, limit: 100 })).data.find((x) => x.metadata?.proyecto === PROYECTO && x.metadata?.plan === p.id)?.id;
    }
    if (!producto) producto = (await s.products.create({ name: nombre, metadata: { proyecto: PROYECTO, plan: p.id, marca: marca.nombre } })).id;
    const base: Stripe.PriceCreateParams = { product: producto, currency: pais.moneda.toLowerCase(), unit_amount: p.importe, lookup_key: lookup, tax_behavior: 'inclusive', metadata: { proyecto: PROYECTO, plan: p.id } };
    if (p.tipo === 'subscripcio') base.recurring = { interval: p.intervalo as 'month' | 'year', interval_count: p.intervaloCantidad as number };
    id = (await s.prices.create(base)).id;
  }
  await guardarAjuste(clau, id);
  return id;
}

export async function clienteStripe(u: Usuari): Promise<string> {
  if (u.stripeCustomerId) {
    try { if (!(await stripe().customers.retrieve(u.stripeCustomerId)).deleted) return u.stripeCustomerId; }
    catch (e) { if ((e as { code?: string }).code !== 'resource_missing') throw e; } // client de l'altre mode (proves/real): se'n crea un de nou
  }
  const c = await stripe().customers.create({ email: u.email, metadata: { usuariId: u.id, proyecto: PROYECTO }, preferred_locales: ['ca', 'es'] });
  await db.usuari.update({ where: { id: u.id }, data: { stripeCustomerId: c.id } });
  return c.id;
}

function finPeriodo(sub: Stripe.Subscription): Date | null {
  if (sub.ended_at) return new Date(sub.ended_at * 1000); // acabada (cancel·lació immediata o final de període): l'accés s'atura aquí
  const item = sub.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_end?: number }) | undefined;
  const seg = item?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end;
  return seg ? new Date(seg * 1000) : null;
}

const VIVES = ['active', 'trialing', 'past_due'];
export const subscripcioViva = (u: Pick<Usuari, 'subscripcioId' | 'subscripcioEstat' | 'subscripcioFins'>) =>
  !!u.subscripcioId && VIVES.includes(u.subscripcioEstat ?? '') && (!u.subscripcioFins || u.subscripcioFins.getTime() > Date.now());

/** Copia el estado de la suscripción de Stripe al usuario. Es una copia: repetirla no cambia nada. */
export async function guardarSubscripcio(sub: Stripe.Subscription, usuariId?: string) {
  const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  const u = await db.usuari.findFirst({ where: usuariId ? { id: usuariId } : { stripeCustomerId: customer } });
  if (!u) return null;
  // Una subscripció antiga que s'acaba no ha de tapar la que la persona té ara.
  if (u.subscripcioId && u.subscripcioId !== sub.id && !VIVES.includes(sub.status)) return u;
  return db.usuari.update({
    where: { id: u.id },
    data: { stripeCustomerId: customer, subscripcioId: sub.id, subscripcioEstat: sub.status, subscripcioFins: finPeriodo(sub), pla: sub.metadata?.plan ?? u.pla, cancelaAlFinal: !!sub.cancel_at_period_end || !!sub.cancel_at, sincronitzat: new Date() },
  });
}

/** Suma dies d'accés complet (passi o regal) a partir del que la persona ja té: ni la prova gratuïta ni un passi anterior es perden. */
export async function sumarDies(tx: Prisma.TransactionClient, usuariId: string, dies: number, desde = new Date()) {
  await tx.$queryRaw`SELECT 1 FROM "Usuari" WHERE "id" = ${usuariId} FOR UPDATE`; // dues compres alhora s'han de sumar, no tapar
  const u = await tx.usuari.findUniqueOrThrow({ where: { id: usuariId } });
  const base = Math.max(desde.getTime(), u.passiFins?.getTime() ?? 0, u.provaFins?.getTime() ?? 0);
  return tx.usuari.update({ where: { id: usuariId }, data: { passiFins: new Date(base + dies * 864e5) } });
}

const repetit = (e: unknown) => (e as { code?: string }).code === 'P2002';

/** Aplica una sessió de Checkout pagada. La crida la tornada del navegador i el webhook, en qualsevol ordre i tantes vegades com calgui: la
 *  compra i el seu efecte van en una sola transacció. Null si la sessió no és d'aquest projecte, no està pagada o l'usuari ja no hi és. */
export async function aplicarSessio(id: string): Promise<Usuari | null> {
  const ses = await stripe().checkout.sessions.retrieve(id, { expand: ['subscription'] });
  const usuariId = ses.client_reference_id ?? ses.metadata?.usuariId;
  if (ses.metadata?.proyecto !== PROYECTO || !usuariId || !livemodeCoherent(ses.livemode) || ses.status !== 'complete') return null;
  const p = plan(ses.metadata?.plan ?? '');
  const u = await db.usuari.findUnique({ where: { id: usuariId } });
  if (!u || !p) return null;
  const desde = new Date(ses.created * 1000);
  let nou: Usuari | null = u, primera = true;
  if (ses.mode === 'subscription') {
    if (!ses.subscription || typeof ses.subscription === 'string') return null;
    nou = await guardarSubscripcio(ses.subscription, usuariId);
    try { await db.pagament.create({ data: { id: ses.id, tipus: 'checkout.subscripcio', usuariId } }); } catch (e) { if (!repetit(e)) throw e; primera = false; }
  } else {
    if (ses.payment_status === 'unpaid') return null;
    const dies = (p as { dies?: number }).dies ?? 92;
    const intent = typeof ses.payment_intent === 'string' ? ses.payment_intent : ses.payment_intent?.id ?? null;
    try {
      nou = await db.$transaction(async (tx) => {
        await tx.pagament.create({ data: { id: ses.id, tipus: 'checkout.passi', usuariId, intent, dies } });
        return sumarDies(tx, usuariId, dies, desde);
      });
    } catch (e) { if (!repetit(e)) throw e; primera = false; }
  }
  if (primera && nou) await correuCompra(nou, p, ses.mode === 'subscription', ses.mode === 'payment' ? ses.amount_total ?? p.importe : p.importe).catch((e) => console.error('correu de compra', e));
  return nou;
}

async function correuCompra(u: Usuari, p: Plan, subscripcio: boolean, centims: number) {
  const ca = u.idioma !== 'es';
  const data = (d: Date | null) => (d ? d.toLocaleDateString(ca ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' }) : '');
  const preu = `${(centims / 100).toFixed(2).replace('.', ',')} €`;
  const base = `${urlBase()}/${ca ? 'ca' : 'es'}`;
  const dies = pais.legal.desistimientoDias;
  const text = ca
    ? `Hola,\n\nJa tens Aprova Premium.\n\n${subscripcio ? `Subscripció ${p.id === 'anual' ? 'anual' : 'mensual'}: ${preu}, IVA inclòs. El període actual acaba el ${data(u.subscripcioFins)} i llavors es renova. La pots cancel·lar amb un clic des del teu compte.` : `Passi de convocatòria: ${preu}, IVA inclòs, un sol pagament. Tens accés a tot fins al ${data(u.passiFins)} i no es renova.`}\n\nComença per aquí: ${base}/avui\nEl teu compte i les factures: ${base}/compte\n\nTens ${dies} dies per desistir i et tornem els diners: respon aquest correu. Condicions: ${base}/legal/condicions\n\nAprova`
    : `Hola,\n\nYa tienes Aprova Premium.\n\n${subscripcio ? `Suscripción ${p.id === 'anual' ? 'anual' : 'mensual'}: ${preu}, IVA incluido. El periodo actual acaba el ${data(u.subscripcioFins)} y entonces se renueva. Puedes cancelarla con un clic desde tu cuenta.` : `Pase de convocatoria: ${preu}, IVA incluido, un solo pago. Tienes acceso a todo hasta el ${data(u.passiFins)} y no se renueva.`}\n\nEmpieza por aquí: ${base}/avui\nTu cuenta y las facturas: ${base}/compte\n\nTienes ${dies} días para desistir y te devolvemos el dinero: responde a este correo. Condiciones: ${base}/legal/condicions\n\nAprova`;
  await enviarCorreo(u.email, ca ? 'Ja tens Aprova Premium' : 'Ya tienes Aprova Premium', text);
}

/** Devolució total o disputa. Si el cobrament era d'un passi, se'n treuen els dies. Si era de la subscripció vigent, es cancel·la a Stripe:
 *  qui ha recuperat els diners no ha de tornar a pagar el mes següent. */
export async function anularCobrament(ch: Stripe.Charge) {
  const intent = typeof ch.payment_intent === 'string' ? ch.payment_intent : ch.payment_intent?.id;
  const pag = intent ? await db.pagament.findUnique({ where: { intent } }) : null;
  if (pag) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.pagament.updateMany({ where: { id: pag.id, revocat: null }, data: { revocat: new Date() } });
      if (count && pag.usuariId) await tx.$executeRaw`UPDATE "Usuari" SET "passiFins" = "passiFins" - make_interval(days => ${pag.dies ?? 0}::int) WHERE "id" = ${pag.usuariId}`;
    });
    return;
  }
  const customer = typeof ch.customer === 'string' ? ch.customer : ch.customer?.id;
  const u = customer ? await db.usuari.findUnique({ where: { stripeCustomerId: customer } }) : null;
  if (!u || !subscripcioViva(u)) return;
  const sub = await stripe().subscriptions.retrieve(u.subscripcioId!);
  if (VIVES.includes(sub.status) && ch.created >= sub.created - 3600) await guardarSubscripcio(await stripe().subscriptions.cancel(sub.id), u.id);
}

/** Un evento de Stripe en modo prueba no debe tocar cuentas de producción ni al revés. */
export const livemodeCoherent = (livemode: boolean) => livemode === !esModoPrueba();

const ESPERA_SINC = 5 * 60e3;
const intentsSinc = new Map<string, number>();
/** Sin webhook configurado, la app se mantiene al día preguntando a Stripe cada 12 horas como mucho, o cada 5 minutos si una suscripción que
 *  consta viva ha pasado de fecha. Las terminadas no vuelven: no se preguntan. El último intento cuenta aunque falle, para que un Stripe caído
 *  no añada segundos a cada página. */
export async function sincronitzarSiCal(u: Usuari): Promise<Usuari> {
  if (modoPago() !== 'stripe' || !u.subscripcioId || ['canceled', 'incomplete_expired'].includes(u.subscripcioEstat ?? '')) return u;
  const ara = Date.now();
  const vell = !u.sincronitzat || ara - u.sincronitzat.getTime() > 12 * 3600e3;
  const caducat = !!u.subscripcioFins && u.subscripcioFins.getTime() < ara;
  if ((!vell && !caducat) || ara - (intentsSinc.get(u.id) ?? 0) < ESPERA_SINC) return u;
  if (intentsSinc.size > 5000) intentsSinc.clear();
  intentsSinc.set(u.id, ara);
  try {
    const sub = await stripe().subscriptions.retrieve(u.subscripcioId, {}, { timeout: 5000, maxNetworkRetries: 0 });
    return (await guardarSubscripcio(sub, u.id)) ?? u;
  } catch (e) {
    // Id del otro modo (pruebas/real) o borrado: no aparecerá por insistir; se vuelve a mirar en 12 horas.
    if ((e as { code?: string }).code === 'resource_missing') return db.usuari.update({ where: { id: u.id }, data: { sincronitzat: new Date() } }).catch(() => u);
    return u;
  }
}

/** Portal de cliente de Stripe (facturas y tarjeta). */
export async function urlPortal(u: Usuari, volver: string): Promise<string> {
  const s = stripe();
  let configuration = await ajuste(`portal:${mode()}`);
  if (!configuration) {
    const lista = await s.billingPortal.configurations.list({ is_default: true, limit: 1 });
    configuration = lista.data[0]?.id ?? (await s.billingPortal.configurations.create({
      business_profile: { headline: `${marca.nombre}: subscripció` },
      features: { invoice_history: { enabled: true }, payment_method_update: { enabled: true }, subscription_cancel: { enabled: true, mode: 'at_period_end' } },
    })).id;
    await guardarAjuste(`portal:${mode()}`, configuration);
  }
  const ses = await s.billingPortal.sessions.create({ customer: await clienteStripe(u), return_url: volver, configuration });
  return ses.url;
}
