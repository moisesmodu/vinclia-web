import type Stripe from 'stripe';
import { usuariActual } from '@/lib/auth';
import { db } from '@/lib/db';
import { modoPago, plan, precioStripe, clienteStripe, stripe, sumarDies, subscripcioViva } from '@/lib/pagos';
import pais from '@/config/paises/es.json';
import marca from '@/config/marca.json';
import { json, error, limitar, origen } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Sessió de Stripe Checkout: subscripció (mensual, anual) o pagament únic (passi de convocatòria de 3 mesos). Ningú no paga dues vegades pel
 *  mateix temps: amb subscripció viva no es ven res més, i una subscripció comprada amb un passi vigent comença a cobrar quan el passi acaba. */
export async function POST(req: Request) {
  if (!(await limitar(req, 'checkout', 10))) return error('massa peticions', 429);
  const u = await usuariActual();
  const b = await req.json().catch(() => ({}));
  const idioma = b?.idioma === 'es' ? 'es' : 'ca';
  const p = plan(String(b?.plan ?? 'mensual'));
  if (!p) return error('pla desconegut');
  if (!u) return json({ url: `/${idioma}/entrar?mode=crear&seguent=${encodeURIComponent(`/${idioma}/preus?pla=${p.id}`)}` });
  const modo = modoPago();
  if (modo === 'off') return error('Pagaments no configurats', 503);
  if (modo === 'demo') {
    if (p.tipo === 'unic') await sumarDies(db, u.id, (p as { dies?: number }).dies ?? 92);
    else {
      const fins = new Date(Date.now() + (p.intervalo === 'year' ? 365 : 30) * 864e5);
      await db.usuari.update({ where: { id: u.id }, data: { subscripcioEstat: 'demo', subscripcioFins: fins, subscripcioId: null, pla: p.id, cancelaAlFinal: false } });
    }
    return json({ url: `/${idioma}/compte?pagat=demo` });
  }
  if (subscripcioViva(u) && !(u.cancelaAlFinal && p.tipo === 'unic')) return json({ url: `/${idioma}/compte?ja=1` });
  const arrel = origen(req);
  const metadata = { usuariId: u.id, plan: p.id, proyecto: 'm-catala' };
  try {
    const comu = {
      customer: await clienteStripe(u),
      line_items: [{ price: await precioStripe(p), quantity: 1 }],
      success_url: `${arrel}/api/checkout/confirmar?session_id={CHECKOUT_SESSION_ID}&idioma=${idioma}`,
      cancel_url: `${arrel}/${idioma}/preus?pla=${p.id}`,
      locale: pais.stripeLocale as 'es',
      allow_promotion_codes: true,
      branding_settings: { display_name: marca.nombre }, // el compte de Stripe és compartit: qui paga ha de veure Aprova
      client_reference_id: u.id,
      metadata,
    } satisfies Stripe.Checkout.SessionCreateParams;
    // Stripe demana que el primer cobrament ajornat sigui com a mínim d'aquí a 48 hores.
    const ajornat = u.passiFins && u.passiFins.getTime() > Date.now() + 49 * 3600e3 ? { trial_end: Math.floor(u.passiFins.getTime() / 1000) } : {};
    const ses = p.tipo === 'unic'
      ? await stripe().checkout.sessions.create({ ...comu, mode: 'payment', invoice_creation: { enabled: true } })
      : await stripe().checkout.sessions.create({ ...comu, mode: 'subscription', subscription_data: { metadata, ...ajornat } });
    return json({ url: ses.url });
  } catch (e) {
    console.error('checkout', e);
    return error('Stripe no respon', 502);
  }
}
