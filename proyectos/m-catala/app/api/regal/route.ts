import { usuariActual } from '@/lib/auth';
import { db, hayDb } from '@/lib/db';
import { sumarDies } from '@/lib/pagos';
import { json, error, limitar } from '@/lib/http';

export const dynamic = 'force-dynamic';

class Rebutjat extends Error {}

/** Bescanvia un codi de regal: suma els dies al compte. Un codi val per a `maxim` persones i una vegada per persona. */
export async function POST(req: Request) {
  if (!hayDb()) return error('Base de dades no configurada', 503);
  if (!(await limitar(req, 'regal', 10, 600_000))) return error('massa peticions', 429);
  const u = await usuariActual();
  if (!u) return error('sense sessió', 401);
  const b = await req.json().catch(() => null);
  const codi = String(b?.codi ?? '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  if (!codi) return error('codi');
  try {
    const nou = await db.$transaction(async (tx) => {
      const n = await tx.$executeRaw`UPDATE "Regal" SET "usos" = "usos" + 1 WHERE "codi" = ${codi} AND "usos" < "maxim" AND ("caduca" IS NULL OR "caduca" > now())`;
      if (!n) throw new Rebutjat();
      await tx.regalUs.create({ data: { codi, usuariId: u.id } });
      const r = await tx.regal.findUniqueOrThrow({ where: { codi } });
      return sumarDies(tx, u.id, r.dies);
    });
    return json({ ok: true, fins: nou.passiFins });
  } catch (e) {
    if (e instanceof Rebutjat) return error('codi', 404);
    if ((e as { code?: string }).code === 'P2002') return error('usat', 409);
    throw e;
  }
}
