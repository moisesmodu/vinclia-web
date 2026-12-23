#!/usr/bin/env node
// Codis de regal (dies d'accés complet sense pagar). Cal DATABASE_URL; al servidor es fa dins del contenidor de l'app.
//   node scripts/regals.mjs crear <nom> [--dies 92] [--persones 1] [--quants 1] [--caduca 2027-03-31] [--nota "per a qui"]
//   node scripts/regals.mjs llista
// <nom> és el començament del codi (CNL → CNL-7KQ4-M2XP). Amb --quants N surten N codis diferents.
import crypto from 'node:crypto';
import { parseArgs } from 'node:util';
import { PrismaClient } from '@prisma/client';

const { values: o, positionals: [ordre, nom] } = parseArgs({ allowPositionals: true, options: { dies: { type: 'string', default: '92' }, persones: { type: 'string', default: '1' }, quants: { type: 'string', default: '1' }, caduca: { type: 'string' }, nota: { type: 'string' } } });
const db = new PrismaClient();
const LLETRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sense I, O, 0 ni 1: es dicten per telèfon
const tros = () => Array.from({ length: 4 }, () => LLETRES[crypto.randomInt(LLETRES.length)]).join('');
const enter = (x, min, max) => { const n = Number(x); if (!Number.isInteger(n) || n < min || n > max) { console.error(`Valor fora de rang: ${x} (${min}-${max})`); process.exit(2); } return n; };

if (ordre === 'crear' && /^[A-Za-z0-9]{2,12}$/.test(nom ?? '')) {
  const dies = enter(o.dies, 1, 400), maxim = enter(o.persones, 1, 1000), quants = enter(o.quants, 1, 500);
  const caduca = o.caduca ? new Date(`${o.caduca}T23:59:59+01:00`) : null;
  if (caduca && Number.isNaN(caduca.getTime())) { console.error('Data no vàlida: AAAA-MM-DD'); process.exit(2); }
  const data = Array.from({ length: quants }, () => ({ codi: `${nom.toUpperCase()}-${tros()}-${tros()}`, dies, maxim, caduca, nota: o.nota ?? null }));
  await db.regal.createMany({ data });
  for (const r of data) console.log(r.codi);
} else if (ordre === 'llista') {
  for (const r of await db.regal.findMany({ orderBy: { creat: 'desc' } })) console.log(`${r.codi}\t${r.dies} dies\t${r.usos}/${r.maxim}\t${r.caduca?.toISOString().slice(0, 10) ?? 'no caduca'}\t${r.nota ?? ''}`);
} else {
  console.error('Ús: regals.mjs crear <nom> [--dies 92] [--persones 1] [--quants 1] [--caduca AAAA-MM-DD] [--nota "…"] | regals.mjs llista');
  process.exitCode = 2;
}
await db.$disconnect();
