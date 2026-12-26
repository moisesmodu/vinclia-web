import type Stripe from 'stripe';
import { stripe, secretosWebhook, concederAcceso, recuperarPago, esDeEsteProyecto } from '@/lib/stripe';
import { error, ok } from '@/lib/http';

/**
 * Webhook de Stripe. Prueba la firma con cada secreto conocido (modo prueba y modo real) y responde 200 a todo evento
 * bien firmado, también a los de otros productos de la cuenta Numi Mates, para que Stripe no los cuente como fallos.
 * Solo se responde 400 cuando ningún secreto valida la firma.
 */
export async function POST(req: Request) {
  const firma = req.headers.get('stripe-signature');
  const secretos = await secretosWebhook().catch(() => [] as string[]);
  if (!firma || secretos.length === 0) return error('sin_firma', 400);
  const crudo = await req.text();
  let evento: Stripe.Event | null = null;
  for (const secreto of secretos) {
    try {
      evento = await stripe().webhooks.constructEventAsync(crudo, firma, secreto);
      break;
    } catch {}
  }
  if (!evento) {
    console.error('webhook: ninguna firma válida', { secretos: secretos.length, livemode: /"livemode":\s*true/.test(crudo) });
    return error('firma_invalida', 400);
  }
  const sesion = evento.data.object as Stripe.Checkout.Session;
  if (!evento.type.startsWith('checkout.session.') || !esDeEsteProyecto(sesion)) return ok({ recibido: true, ignorado: true });
  if (evento.type === 'checkout.session.completed' || evento.type === 'checkout.session.async_payment_succeeded') {
    await concederAcceso(sesion);
  }
  if (evento.type === 'checkout.session.expired') await recuperarPago(sesion);
  return ok({ recibido: true });
}
