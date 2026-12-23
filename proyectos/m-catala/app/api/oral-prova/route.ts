import { usuariActual, esPremium } from '@/lib/auth';
import { hayDb } from '@/lib/db';
import { demanar, hiHaLLM } from '@/lib/correccio/llm';
import { ESQUEMA_ORAL, SISTEMA_ORAL, encarrecOral, llegirOral, percentOral, provesOrals, type ResultatProvaOral } from '@/lib/oral-prova';
import { json, error, limitar, anonId, clauUs, sumarUs } from '@/lib/http';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Puntua un simulacre oral a partir de la transcripció que ha fet el navegador (aquí no arriba cap àudio). Cal prova gratuïta o Premium. */
export async function POST(req: Request) {
  if (!(await limitar(req, 'oral-prova', 6))) return error('massa peticions', 429);
  const u = await usuariActual();
  if (hayDb() && !esPremium(u)) return error('quota', 402);
  const b = await req.json().catch(() => null);
  const prova = provesOrals.find((p) => p.id === b?.provaId);
  if (!prova || !Array.isArray(b?.respostes)) return error('dades');
  const torns = prova.torns?.length ?? 1;
  const respostes = (b.respostes as unknown[]).slice(0, torns).map((r) => String(r ?? '').slice(0, 6000));
  const paraules = respostes.join(' ').trim().split(/\s+/).filter(Boolean).length;
  if (paraules < 15) return error('curt');
  const segons = Math.min(prova.segons * torns + 10, Math.max(1, Math.round(Number(b.segons) || 1)));
  if (!hiHaLLM()) return error('sense nota', 503);
  const idiomaExpl = ['ca', 'es', 'en', 'ar', 'ro', 'fr'].includes(b?.idiomaExpl) ? b.idiomaExpl : 'ca';
  const r = await demanar({ sistema: SISTEMA_ORAL, cos: encarrecOral(prova, respostes, segons, idiomaExpl), esquema: ESQUEMA_ORAL }, llegirOral);
  if (!r) return error('sense nota', 503);
  if (hayDb()) await sumarUs(clauUs(u?.id, await anonId()), 'oralSegons', segons).catch((e) => console.error('oral-prova: us', e));
  return json({ criteris: r.criteris, millores: r.millores, resum: r.resum, percent: percentOral(r.criteris), paraules, paraulesMinut: Math.round((60 * paraules) / segons) } satisfies ResultatProvaOral);
}
