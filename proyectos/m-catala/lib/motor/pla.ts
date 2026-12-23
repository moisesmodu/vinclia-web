import type { Area, Convocatoria, Examen, Nivell } from '../tipos';
import type { ResultatDiagnostic } from './diagnostic';
import { avuiISO, sumaDies as suma } from './ratxa';

/** Pla cap a la data de la convocatòria: sessions de 10 a 20 minuts amb 40 % de repàs dels errors propis, 40 % de l'àrea més feble
 *  ponderada pel seu pes a l'examen i 20 % de producció; minisimulacre setmanal (diumenge); simulacre complet els diumenges de les dues
 *  últimes setmanes abans de la prova. El pla arriba fins al dia abans de la prova, sigui quan sigui (no es talla a 200 dies); sense
 *  convocatòria, 90 dies. Si la prova és tan a prop que no hi cau cap diumenge, el simulacre es posa a mig camí. */
export type BlocPla = { tipus: 'repas' | 'feble' | 'produccio'; area: Area; minuts: number };
export type SessioPla = { data: string; tipus: 'normal' | 'minisimulacre' | 'simulacre' | 'descans'; blocs: BlocPla[]; minuts: number };
export type Pla = { creat: string; nivell: Nivell; convocatoria: string | null; dataProva: string | null; minuts: number; sessions: SessioPla[]; areaFeble: Area; recalibrat: string };

const dies = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const DIES_SENSE_PROVA = 90;

/** Àrea on més es guanya: distància al mínim (o a 70) multiplicada pel pes a l'examen. Només àrees entrenables a la sessió 1. */
export function areaFeble(ex: Examen, diag: ResultatDiagnostic | undefined): Area {
  const entrenables: Area[] = ['us', 'escrit', 'lectura', 'co'];
  let millor: Area = 'us', max = -1;
  for (const a of ex.arees) {
    if (!entrenables.includes(a.id)) continue;
    const nota = diag?.arees.find((x) => x.id === a.id)?.nota ?? 50;
    const minimArea = a.minimPunts && a.puntsMax ? (100 * a.minimPunts) / a.puntsMax : null;
    const objectiu = (minimArea ?? ex.parts[a.part]?.minim ?? ex.aptoGlobal ?? 65) + 8;
    const guany = Math.max(0, objectiu - nota) * a.pes;
    if (guany > max) { max = guany; millor = a.id; }
  }
  return millor;
}

function crearSessions(ex: Examen, inici: string, total: number, dataProva: string | null, minuts: number, feble: Area): SessioPla[] {
  const minutsSimulacre = ex.arees.filter((a) => a.part === 'escrita').reduce((s, a) => s + a.minuts, 0);
  const sessions: SessioPla[] = [];
  for (let i = 0; i < total; i++) {
    const data = suma(inici, i);
    const dow = new Date(data + 'T00:00:00Z').getUTCDay();
    const duesUltimesSetmanes = dataProva ? dies(data, dataProva) <= 14 : false;
    if (dow === 0 && duesUltimesSetmanes) { sessions.push({ data, tipus: 'simulacre', blocs: [], minuts: minutsSimulacre }); continue; }
    if (dow === 0 && i > 0) { sessions.push({ data, tipus: 'minisimulacre', blocs: [], minuts: 20 }); continue; }
    const repas = Math.round(minuts * 0.4), produccio = Math.max(2, Math.round(minuts * 0.2));
    const blocs: BlocPla[] = [
      { tipus: 'repas', area: 'us', minuts: repas },
      { tipus: 'feble', area: feble, minuts: minuts - repas - produccio },
      { tipus: 'produccio', area: dow % 2 === 0 ? 'escrit' : 'oral', minuts: produccio },
    ];
    sessions.push({ data, tipus: 'normal', blocs, minuts });
  }
  // Prova tan a prop que cap diumenge no ha caigut a les dues últimes setmanes: simulacre a mig camí (si hi ha almenys 2 sessions).
  if (dataProva && sessions.length >= 2 && !sessions.some((s) => s.tipus === 'simulacre')) {
    const k = Math.floor(sessions.length / 2);
    sessions[k] = { data: sessions[k].data, tipus: 'simulacre', blocs: [], minuts: minutsSimulacre };
  }
  return sessions;
}

export function generarPla(ex: Examen, nivell: Nivell, conv: Convocatoria | undefined, minuts: number, diag: ResultatDiagnostic | undefined, avui = avuiISO()): Pla {
  const dataProva = conv?.prova && conv.prova >= avui ? conv.prova : null;
  const feble = areaFeble(ex, diag);
  const total = dataProva ? dies(avui, dataProva) : DIES_SENSE_PROVA; // sessions des d'avui fins al dia abans de la prova
  return { creat: avui, nivell, convocatoria: conv?.id ?? null, dataProva, minuts, sessions: crearSessions(ex, avui, total, dataProva, minuts, feble), areaFeble: feble, recalibrat: avui };
}

export const sessioDe = (pla: Pla | undefined, data = avuiISO()) => pla?.sessions.find((s) => s.data === data);

/** Estat de la finestra d'inscripció de la convocatòria (avís de 14 dies abans i durant la finestra). */
export function estatInscripcio(conv: Convocatoria | undefined, avui = avuiISO()): { estat: 'abans' | 'oberta' | 'tancada' | 'sense'; dies: number } {
  if (!conv?.inscripcio) return { estat: 'sense', dies: 0 };
  const { inici, fi } = conv.inscripcio;
  if (avui < inici) return { estat: 'abans', dies: dies(avui, inici) };
  if (avui <= fi) return { estat: 'oberta', dies: dies(avui, fi) };
  return { estat: 'tancada', dies: 0 };
}

/** Dies que falten per a la prova; null sense convocatòria o si la prova ja ha passat (mai un nombre negatiu). */
export const diesFinsProva = (conv: Convocatoria | undefined, avui = avuiISO()) => (conv?.prova && conv.prova >= avui ? dies(avui, conv.prova) : null);

/** Recalibratge setmanal: canvia l'àrea feble segons les darreres respostes, sense reiniciar el pla. Abans, si no hi ha una prova futura i les
 *  sessions s'acaben (90 dies sense convocatòria, o prova ja passada), les allarga: si no, «avui» es queda sense sessió per sempre. */
export function recalibrar(pla: Pla, ex: Examen, diag: ResultatDiagnostic | undefined, notesRecents: Partial<Record<Area, number>>, avui = avuiISO()): Pla {
  if (!(pla.dataProva && pla.dataProva >= avui)) {
    const ultima = pla.sessions[pla.sessions.length - 1]?.data ?? '';
    if (ultima < suma(avui, 7)) {
      const inici = ultima >= avui ? suma(ultima, 1) : avui;
      pla = { ...pla, dataProva: null, sessions: [...pla.sessions.slice(-30), ...crearSessions(ex, inici, DIES_SENSE_PROVA, null, pla.minuts, pla.areaFeble)] };
    }
  }
  if (dies(pla.recalibrat, avui) < 7) return pla;
  const d = diag ? { ...diag, arees: diag.arees.map((a) => ({ ...a, nota: notesRecents[a.id] !== undefined ? Math.round((a.nota + 2 * (notesRecents[a.id] as number)) / 3) : a.nota })) } : diag;
  const feble = areaFeble(ex, d);
  return { ...pla, areaFeble: feble, recalibrat: avui, sessions: pla.sessions.map((s) => (s.data >= avui && s.tipus === 'normal' ? { ...s, blocs: s.blocs.map((b) => (b.tipus === 'feble' ? { ...b, area: feble } : b)) } : s)) };
}
