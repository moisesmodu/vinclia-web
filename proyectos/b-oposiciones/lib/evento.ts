import { medir } from './medir';

/**
 * Eventos del embudo en Umami (test gratis → oferta → registro → Checkout).
 * Nombres fijos para comparar semanas: test_inicio, test_fin, oferta_clic, plan_clic, registro_ok, checkout_ir.
 */
export const evento = medir;
