import type { Prisma } from '@prisma/client';
import { usuariActual } from '@/lib/auth';
import { db, hayDb } from '@/lib/db';
import { json, error, limitar } from '@/lib/http';
import { convocatoria } from '@/lib/datos';
import { estatValid, fusionarEstats } from '@/lib/estat-fusio';
import { NIVELLS } from '@/lib/tipos';

export const dynamic = 'force-dynamic';

const nivellValid = (x: unknown) => (typeof x === 'string' && (NIVELLS as string[]).includes(x) ? x : null);

const MAX_ESTAT = 2_000_000; // qui practica cada dia un any sencer arriba a prop d'1 MB

/** Progrés sincronitzat (estat sencer del navegador) per a qui té compte. Permanent i exportable. Es fusiona per camp al client i també en
 *  desar (lib/estat-fusio.ts): un dispositiu amb dades velles no esborra el que s'ha fet en un altre. */
export async function GET(req: Request) {
  if (!hayDb()) return error('Base de dades no configurada', 503);
  const u = await usuariActual();
  if (!u) return error('sense sessió', 401);
  const nivell = nivellValid(new URL(req.url).searchParams.get('nivell'));
  const p = (nivell ? await db.progres.findUnique({ where: { usuariId_nivell: { usuariId: u.id, nivell } } }) : null) ?? (await db.progres.findFirst({ where: { usuariId: u.id, nivell: { not: 'cap' } }, orderBy: { actualitzat: 'desc' } }))
    ?? (await db.progres.findFirst({ where: { usuariId: u.id } })); // «cap»: un navegador encara sense nivell; mai per davant del progrés de debò
  return json({ dades: p?.dades ?? null, actualitzat: p?.actualitzat ?? null });
}

export async function PUT(req: Request) {
  if (!hayDb()) return error('Base de dades no configurada', 503);
  if (!(await limitar(req, 'progres', 60))) return error('massa peticions', 429);
  const u = await usuariActual();
  if (!u) return error('sense sessió', 401);
  const b = await req.json().catch(() => null);
  const nou = estatValid(b?.dades);
  if (!nou) return error('dades');
  const nivell = nivellValid(b.nivell) ?? 'cap';
  if (JSON.stringify(b.dades).length > MAX_ESTAT) return error('massa gran', 413);
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM "Usuari" WHERE "id" = ${u.id} FOR UPDATE`; // dos dispositius alhora: l'un darrere l'altre
    const desat = estatValid((await tx.progres.findUnique({ where: { usuariId_nivell: { usuariId: u.id, nivell } } }))?.dades);
    const dades = (desat ? fusionarEstats(nou, desat) : nou) as unknown as Prisma.InputJsonValue;
    await tx.progres.upsert({ where: { usuariId_nivell: { usuariId: u.id, nivell } }, update: { dades }, create: { usuariId: u.id, nivell, dades } });
  });
  const pn = nivellValid(nou.perfil?.nivell);
  const pc = typeof nou.perfil?.convocatoria === 'string' && convocatoria(nou.perfil.convocatoria) ? nou.perfil.convocatoria : null;
  if (pn && (u.nivell !== pn || u.convocatoria !== pc)) await db.usuari.update({ where: { id: u.id }, data: { nivell: pn, convocatoria: pc } });
  return json({ ok: true });
}
