import { aplicarSessio, modoPago } from '@/lib/pagos';
import { hayDb } from '@/lib/db';
import { origen } from '@/lib/http';

export const dynamic = 'force-dynamic';

/** Tornada de Stripe Checkout: aplica la compra sense esperar el webhook. Recarregar aquesta URL no suma res (vegeu aplicarSessio), i la compra
 *  va sempre al compte que la va iniciar, no al del navegador que obre l'enllaç. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const idioma = u.searchParams.get('idioma') === 'es' ? 'es' : 'ca';
  const a = (ruta: string) => Response.redirect(`${origen(req)}/${idioma}${ruta}`, 303);
  const id = u.searchParams.get('session_id');
  if (modoPago() !== 'stripe' || !hayDb() || !id || !/^cs_[A-Za-z0-9_]+$/.test(id)) return a('/preus');
  try {
    if (await aplicarSessio(id)) return a('/compte?pagat=1');
  } catch (e) {
    console.error('checkout/confirmar', e);
    return a('/compte?pagat=pendent'); // ha tornat de pagar: el webhook ho acabarà d'aplicar
  }
  return a('/preus?error=1');
}
