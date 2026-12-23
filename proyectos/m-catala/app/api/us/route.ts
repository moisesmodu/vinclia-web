import { usuariActual, esPremium } from '@/lib/auth';
import { db, hayDb } from '@/lib/db';
import { json, anonId, clauUs } from '@/lib/http';
import pais from '@/config/paises/es.json';

export const dynamic = 'force-dynamic';

/** Quotes gratuïtes del mes (servidor) per a la persona (compte o navegador anònim). */
export async function GET() {
  const u = await usuariActual();
  const clau = clauUs(u?.id, await anonId());
  const us = hayDb() ? await db.us.findUnique({ where: { clau } }) : null;
  return json({ premium: esPremium(u), veuServidor: !!process.env.WHISPER_URL, limits: pais.gratis, us: { correccions: us?.correccions ?? 0, simulacres: us?.simulacres ?? 0, oralSegons: us?.oralSegons ?? 0, diagnostics: us?.diagnostics ?? 0 } });
}
