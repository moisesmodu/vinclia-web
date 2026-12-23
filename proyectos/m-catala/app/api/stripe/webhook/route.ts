import type Stripe from 'stripe';
import { stripe, guardarSubscripcio, modoPago, aplicarSessio, anularCobrament, livemodeCoherent } from '@/lib/pagos';
import { hayDb } from '@/lib/db';
import { error, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Webhook de Stripe. Cada efecte es pot repetir sense conseqüències, així que no cal recordar quins esdeveniments han arribat: si alguna cosa
 *  falla, la resposta és 500 i Stripe hi torna. La subscripció es llegeix sempre de Stripe, perquè els esdeveniments poden arribar desordenats.
 *  El compte de Stripe és compartit amb altres productes: el que no és d'aquest projecte s'ignora. */
export async function POST(req: Request) {
  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto || modoPago() !== 'stripe') return error('webhook no configurat', 501);
  if (!hayDb()) return error('Base de dades no configurada', 503);
  const cuerpo = await req.text();
  let ev: Stripe.Event;
  try { ev = stripe().webhooks.constructEvent(cuerpo, req.headers.get('stripe-signature') ?? '', secreto); } catch { return error('signatura invàlida', 400); }
  if (!livemodeCoherent(ev.livemode)) return error('livemode incoherent amb STRIPE_MODO', 400);
  try {
    if (ev.type.startsWith('customer.subscription.')) {
      const sub = ev.data.object as Stripe.Subscription;
      if (sub.metadata?.proyecto === 'm-catala') await guardarSubscripcio(await stripe().subscriptions.retrieve(sub.id), sub.metadata.usuariId || undefined);
    } else if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
      const ses = ev.data.object;
      if (ses.metadata?.proyecto === 'm-catala') await aplicarSessio(ses.id);
    } else if (ev.type === 'charge.refunded') {
      if (ev.data.object.refunded) await anularCobrament(ev.data.object); // una devolució parcial no treu l'accés
    } else if (ev.type === 'charge.dispute.created') {
      const ch = ev.data.object.charge;
      await anularCobrament(typeof ch === 'string' ? await stripe().charges.retrieve(ch) : ch);
    }
  } catch (e) {
    console.error('webhook', ev.type, ev.id, e);
    return error('no aplicat', 500);
  }
  return json({ rebut: true });
}
