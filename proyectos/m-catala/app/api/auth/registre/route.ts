import { db, hayDb } from '@/lib/db';
import { hashClave, iniciarSesion } from '@/lib/auth';
import { json, error, limitar } from '@/lib/http';
import { convocatoria, pais } from '@/lib/datos';
import { NIVELLS } from '@/lib/tipos';

export const dynamic = 'force-dynamic';

/** Alta amb 7 dies de prova. Límit per IP pensat per a una aula sencera darrere de la mateixa connexió. */
export async function POST(req: Request) {
  if (!hayDb()) return error('Base de dades no configurada', 503);
  if (!(await limitar(req, 'registre', 20))) return error('massa peticions', 429);
  const b = await req.json().catch(() => null);
  const email = String(b?.email ?? '').trim().toLowerCase();
  const clau = String(b?.clau ?? '');
  const idioma = b?.idioma === 'es' ? 'es' : 'ca';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return error('email');
  if (clau.length < 8 || clau.length > 200) return error('curta');
  if (!b?.accepto) return error('accepto');
  const nivell = typeof b?.nivell === 'string' && (NIVELLS as string[]).includes(b.nivell) ? b.nivell : null;
  const conv = typeof b?.convocatoria === 'string' && convocatoria(b.convocatoria) ? b.convocatoria : null;
  if (await db.usuari.findUnique({ where: { email } })) return error('existeix', 409);
  const provaFins = new Date(Date.now() + ((pais as { provaDies?: number }).provaDies ?? 7) * 86400000);
  const u = await db.usuari.create({ data: { email, hash: hashClave(clau), idioma, nivell, convocatoria: conv, provaFins } })
    .catch((e: { code?: string }) => { if (e.code === 'P2002') return null; throw e; }); // doble clic: l'altra petició l'ha creat primer
  if (!u) return error('existeix', 409);
  await iniciarSesion(u.id, u.sessioVersio);
  return json({ ok: true });
}
