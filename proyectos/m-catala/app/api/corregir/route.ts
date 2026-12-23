import { usuariActual, esPremium } from '@/lib/auth';
import { db, hayDb } from '@/lib/db';
import { corregir } from '@/lib/correccio';
import { tasca as tascaDe } from '@/lib/datos';
import { json, error, limitar, anonId, clauUs, consumirQuota, tornarQuota, type CampUs } from '@/lib/http';
import pais from '@/config/paises/es.json';
import type { Nivell } from '@/lib/tipos';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Correcció escrita per criteris. Quota gratuïta: config/paises (correccionsMes) per compte o navegador, consumida de manera atòmica; si no
 *  s'ha pogut posar nota, es torna.
 *  Exempcions (ja no les decideix el client): la correcció del diagnòstic, una vegada al mes (camp Us.diagnostics); la del simulacre,
 *  només si aquest mes s'ha iniciat un simulacre (Us.simulacres ≥ 1) i com a màxim 2 correccions per simulacre iniciat (Us.correccionsSim). */
export async function POST(req: Request) {
  const u = await usuariActual();
  if (!(await limitar(req, 'corregir', 12, 60_000, u?.id))) return error('massa peticions', 429); // amb sessió, per persona: una aula surt per una sola IP
  const b = await req.json().catch(() => null);
  const text = String(b?.text ?? '').trim();
  const nivell = (['B1', 'B2', 'C1', 'C2'].includes(b?.nivell) ? b.nivell : 'C1') as Nivell;
  const idiomaExpl = ['ca', 'es', 'en', 'ar', 'ro', 'fr'].includes(b?.idiomaExpl) ? b.idiomaExpl : 'ca';
  if (text.split(/\s+/).length < 15) return error('curt');
  if (text.length > 8000) return error('llarg', 413);
  const anon = await anonId();
  const premium = esPremium(u);
  const clau = clauUs(u?.id, anon);
  const context = b?.context === 'diagnostic' || b?.context === 'simulacre' ? (b.context as 'diagnostic' | 'simulacre') : null;
  // Topall de seguretat per a comptes amb accés complet: ningú no escriu 40 redaccions en un dia, i cada correcció es paga.
  if (premium && !(await limitar(req, 'corregir-dia-compte', 40, 86_400_000, u!.id))) return error('massa peticions', 429);
  let camp: CampUs | null = null;
  if (hayDb() && !premium) {
    // Topall diari per IP per a qui no paga: cada correcció té un cost i la galeta anònima es pot esborrar.
    if (!(await limitar(req, 'corregir-dia', 25, 86_400_000))) return error('massa peticions', 429);
    if (context === 'diagnostic') { if (await consumirQuota(clau, 'diagnostics', 1)) camp = 'diagnostics'; }
    else if (context === 'simulacre') {
      const us = await db.us.findUnique({ where: { clau } });
      if ((us?.simulacres ?? 0) > 0 && (await consumirQuota(clau, 'correccionsSim', (us?.simulacres ?? 0) * 2))) camp = 'correccionsSim';
    }
    if (!camp && (await consumirQuota(clau, 'correccions', pais.gratis.correccionsMes))) camp = 'correccions';
    if (!camp) return error('quota', 402);
  }
  const t = b?.tascaId ? tascaDe(String(b.tascaId)) ?? null : null;
  const r = await corregir(t?.nivell ?? nivell, text, t, idiomaExpl);
  if (!r.nota && camp) await tornarQuota(clau, camp).catch((e) => console.error('corregir: quota', e));
  if (hayDb()) {
    try {
      await db.correccio.create({ data: { usuariId: u?.id ?? null, anonId: u ? null : anon, nivell, tascaId: t?.id ?? null, paraules: r.paraules, resultat: { nota: r.nota, criteris: r.criteris, motor: r.motor, errors: r.errors.length, avisos: r.avisos, context } as object, motor: r.motor, ms: r.ms, tokensIn: r.tokensIn, tokensOut: r.tokensOut } });
    } catch (e) { console.error('corregir: registre', e); }
  }
  return json(r);
}
