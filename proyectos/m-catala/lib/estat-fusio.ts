import type { Estat } from './estat';
import type { EstatRatxa } from './motor/ratxa';
import type { Targeta } from './motor/repas';

/** Fusió de l'estat de dos dispositius. Funcions pures: les fan servir el navegador (lib/estat.ts) i el servidor (/api/progres). */
export const mesISO = () => new Date().toISOString().slice(0, 7);

const ms = (iso: string | undefined) => (iso ? new Date(iso).getTime() || 0 : 0);
const unioPer = <T,>(a: T[], b: T[], clau: (x: T) => string, max: number, ordre: (x: T) => string): T[] => {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) m.set(clau(x), x);
  return [...m.values()].sort((x, y) => ordre(x).localeCompare(ordre(y))).slice(-max);
};

/** L'última repassada mana, no el venciment més llunyà: una errada d'avui (venç en 10 minuts) no pot perdre contra la còpia antiga que
 *  vencia d'aquí a 30 dies. */
const mesNova = (a: Targeta, b: Targeta): boolean => {
  const ra = ms(String(a.card?.last_review ?? '')), rb = ms(String(b.card?.last_review ?? ''));
  if (ra !== rb) return ra > rb;
  const na = a.historial?.length ?? 0, nb = b.historial?.length ?? 0;
  return na !== nb ? na > nb : ms(String(a.card?.due)) >= ms(String(b.card?.due));
};

/** Fusió de dos estats (local i servidor) camp a camp. Cap costat «guanya» en bloc. */
export function fusionarEstats(local: Estat, remot: Estat): Estat {
  const nou = ms(remot.actualitzat) > ms(local.actualitzat) ? remot : local; // per als camps escalars (perfil, pla, diagnòstic actual)
  const targetes: Record<string, Targeta> = { ...remot.targetes };
  for (const [id, t] of Object.entries(local.targetes ?? {})) {
    const r = targetes[id];
    if (!r || mesNova(t, r)) targetes[id] = t;
  }
  const dies = Array.from(new Set([...(local.ratxa?.dies ?? []), ...(remot.ratxa?.dies ?? [])])).sort().slice(-400);
  const congelacions: Record<string, string[]> = { ...remot.ratxa?.congelacions };
  for (const [mes, ds] of Object.entries(local.ratxa?.congelacions ?? {})) congelacions[mes] = Array.from(new Set([...(congelacions[mes] ?? []), ...ds])).sort();
  const ratxa: EstatRatxa = { dies, congelacions, compromis: nou.ratxa?.compromis ?? local.ratxa?.compromis ?? remot.ratxa?.compromis ?? null, compromisVist: !!(local.ratxa?.compromisVist || remot.ratxa?.compromisVist) };
  const quotes = local.quotes.mes === remot.quotes?.mes
    ? { mes: local.quotes.mes, correccions: Math.max(local.quotes.correccions, remot.quotes.correccions), simulacres: Math.max(local.quotes.simulacres, remot.quotes.simulacres), oralSegons: Math.max(local.quotes.oralSegons, remot.quotes.oralSegons) }
    : local.quotes.mes === mesISO() ? local.quotes : remot.quotes?.mes === mesISO() ? remot.quotes : local.quotes;
  const diagnostics = unioPer([...(remot.diagnostics ?? []), ...(remot.diagnostic ? [remot.diagnostic] : [])], [...(local.diagnostics ?? []), ...(local.diagnostic ? [local.diagnostic] : [])], (d) => d.data, 20, (d) => d.data);
  return {
    ...nou,
    v: 1,
    perfil: nou.perfil ?? local.perfil ?? remot.perfil,
    pla: nou.pla ?? local.pla ?? remot.pla,
    diagnostic: diagnostics[diagnostics.length - 1] ?? nou.diagnostic,
    diagnostics,
    ratxa,
    targetes,
    respostes: unioPer(remot.respostes ?? [], local.respostes ?? [], (r) => `${r.itemId}|${r.data}`, 2000, (r) => r.data),
    sessions: unioPer(remot.sessions ?? [], local.sessions ?? [], (s) => `${s.data}|${s.tipus}|${s.minuts}`, 400, (s) => s.data),
    simulacres: unioPer(remot.simulacres ?? [], local.simulacres ?? [], (s) => `${s.id}|${s.data}`, 30, (s) => s.data),
    correccions: unioPer(remot.correccions ?? [], local.correccions ?? [], (c) => `${c.tascaId}|${c.data}`, 100, (c) => c.data),
    oral: unioPer(remot.oral ?? [], local.oral ?? [], (o) => `${o.lecturaId}|${o.data}`, 100, (o) => o.data),
    quotes,
    actualitzat: new Date(Math.max(ms(local.actualitzat), ms(remot.actualitzat))).toISOString(),
  };
}

/** Estat que arriba de fora amb la forma mínima per fusionar-lo; null si no ho és. */
export function estatValid(x: unknown): Estat | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const e = x as Record<string, unknown>;
  const llista = (k: string) => (Array.isArray(e[k]) ? (e[k] as unknown[]).filter((v) => v && typeof v === 'object') : []);
  const objecte = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const q = objecte(e.quotes), r = objecte(e.ratxa);
  return {
    ...e, v: 1,
    ...Object.fromEntries(['diagnostics', 'respostes', 'sessions', 'simulacres', 'correccions', 'oral'].map((k) => [k, llista(k).filter((v) => typeof (v as { data?: unknown }).data === 'string')])),
    targetes: Object.fromEntries(Object.entries(objecte(e.targetes)).filter(([, t]) => t && typeof (t as Targeta).card === 'object' && (t as Targeta).card)),
    ratxa: { ...r, dies: Array.isArray(r.dies) ? r.dies.filter((d) => typeof d === 'string') : [], congelacions: Object.fromEntries(Object.entries(objecte(r.congelacions)).filter(([, d]) => Array.isArray(d))) },
    quotes: { mes: typeof q.mes === 'string' ? q.mes : '', correccions: num(q.correccions), simulacres: num(q.simulacres), oralSegons: num(q.oralSegons) },
    actualitzat: typeof e.actualitzat === 'string' && !Number.isNaN(Date.parse(e.actualitzat)) ? e.actualitzat : new Date(0).toISOString(),
  } as unknown as Estat;
}
