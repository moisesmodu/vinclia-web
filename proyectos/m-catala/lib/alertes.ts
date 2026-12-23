import type { Convocatoria, Idioma } from './tipos';
import type { ResultatCorreu } from './correo';
import { sumaDies } from './motor/ratxa';

/** Avisos d'inscripció: un correu quan s'obre i un altre 7 dies abans que es tanqui. Només de convocatòries verificades i amb dates no
 *  estimades. Si els dos avisos coincideixen (inscripcions de 7 dies o menys, com les de la DPL), s'envia un sol correu que ja diu quan acaba.
 *  Aquest fitxer no toca ni la base ni la xarxa: el cron (app/api/cron/prova) li passa les funcions que ho fan. */
export type FilaAlerta = { email: string; nivell: string; idioma: string; avisos: string[] };
export type Avis = { email: string; idioma: Idioma; conv: Convocatoria; tipus: 'oberta' | 'tanca'; claus: string[] };

const DATA = /^\d{4}-\d{2}-\d{2}$/;
export const DIES_TANCA = 7;

/** Avisos que toca enviar avui (data ISO a Madrid), primer els que tanquen abans. Les alertes s'ajunten per correu: qui en té del B2 i del C1
 *  rep un sol avís de la convocatòria que serveix per a tots dos nivells. */
export function avisosPendents(alertes: FilaAlerta[], convocatories: Convocatoria[], avui: string): Avis[] {
  const persones = new Map<string, FilaAlerta[]>();
  for (const a of alertes) persones.set(a.email, [...(persones.get(a.email) ?? []), a]);
  const obertes = convocatories
    .filter((c) => c.verificat === true && c.inscripcio && !c.inscripcio.estimada && DATA.test(c.inscripcio.inici) && DATA.test(c.inscripcio.fi) && c.inscripcio.inici <= avui && avui <= c.inscripcio.fi)
    .sort((a, b) => a.inscripcio!.fi.localeCompare(b.inscripcio!.fi));
  const res: Avis[] = [];
  for (const conv of obertes) for (const [email, files] of persones) {
    const seves = files.filter((f) => f.nivell === conv.nivell || (conv.nivells as string[] | undefined)?.includes(f.nivell));
    if (!seves.length) continue;
    const fets = new Set(files.flatMap((f) => f.avisos));
    const claus = [`${conv.id}:oberta`, ...(sumaDies(conv.inscripcio!.fi, -DIES_TANCA) <= avui ? [`${conv.id}:tanca`] : [])].filter((k) => !fets.has(k));
    if (!claus.length) continue;
    // Si l'avís de tancament ja ha sortit, el d'obertura no té sentit.
    if (fets.has(`${conv.id}:tanca`)) continue;
    res.push({ email, idioma: seves[0].idioma === 'es' ? 'es' : 'ca', conv, tipus: claus.includes(`${conv.id}:oberta`) ? 'oberta' : 'tanca', claus });
  }
  return res;
}

const dia = (iso: string, i: Idioma) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(i === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const diesEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

export function textAvis(a: Avis, avui: string, baixa: string): { assumpte: string; text: string } {
  const { conv, idioma: i } = a; const ca = i === 'ca';
  const { fi } = conv.inscripcio!; const nom = conv.nom[i] ?? conv.nom.ca; const queden = diesEntre(avui, fi);
  const compte = ca ? (queden === 0 ? 'Avui és l\'últim dia' : queden === 1 ? 'Queda 1 dia' : `Queden ${queden} dies`) : queden === 0 ? 'Hoy es el último día' : queden === 1 ? 'Queda 1 día' : `Quedan ${queden} días`;
  const assumpte = a.tipus === 'oberta' ? (ca ? `Inscripció oberta: ${nom}` : `Inscripción abierta: ${nom}`) : `${compte} ${ca ? "per inscriure't" : 'para inscribirte'}: ${nom}`;
  const taxa = typeof conv.taxa === 'number' ? `${conv.taxa.toFixed(2).replace('.', ',')} €` : '';
  const nota = conv.taxaNota?.[i] ?? '';
  const linies = ca
    ? ['Hola,', a.tipus === 'oberta' ? `Ja et pots inscriure a: ${nom}.` : `S'acaba la inscripció de: ${nom}.`,
      [`Últim dia per inscriure't: ${dia(fi, i)} (${compte.toLowerCase()}).`, `Dia de la prova: ${dia(conv.prova, i)}.`, taxa && `Taxa: ${taxa}.`, nota].filter(Boolean).join('\n'),
      `Inscripció i informació oficial: ${conv.url}`, "Comprova-hi l'hora límit i no ho deixis per a l'últim dia. La inscripció es fa al web de l'organisme, no a Aprova.", 'Aprova', `Per no rebre més avisos: ${baixa}`]
    : ['Hola:', a.tipus === 'oberta' ? `Ya puedes inscribirte en: ${nom}.` : `Se acaba la inscripción de: ${nom}.`,
      [`Último día para inscribirte: ${dia(fi, i)} (${compte.toLowerCase()}).`, `Día de la prueba: ${dia(conv.prova, i)}.`, taxa && `Tasa: ${taxa}.`, nota].filter(Boolean).join('\n'),
      `Inscripción e información oficial: ${conv.url}`, 'Comprueba allí la hora límite y no lo dejes para el último día. La inscripción se hace en la web del organismo, no en Aprova.', 'Aprova', `Para no recibir más avisos: ${baixa}`];
  return { assumpte, text: linies.join('\n\n') };
}

export type Eines = {
  /** Apunta els avisos abans d'enviar-los; false si un altre procés ja ho ha fet. */
  reservar(email: string, claus: string[]): Promise<boolean>;
  alliberar(email: string, claus: string[]): Promise<void>;
  enviar(para: string, assumpte: string, text: string, clau: string): Promise<ResultatCorreu>;
  baixa(email: string): string;
  esperar(ms: number): Promise<void>;
};

/** Envia els avisos d'avui. Primer s'apunta i després s'envia, així un tall a mitges no pot repetir cap correu. L'apunt només es desfà quan és
 *  segur que no ha sortit; si no se sap, es reintenta amb la mateixa clau d'idempotència i, si continua el dubte, es dona per enviat.
 *  Amb 3 dubtosos seguits s'atura (Resend caigut): els que queden surten l'endemà. */
export async function enviarAvisos(alertes: FilaAlerta[], convocatories: Convocatoria[], avui: string, e: Eines, { max = 500, fins = Infinity }: { max?: number; fins?: number } = {}) {
  const pendents = avisosPendents(alertes, convocatories, avui);
  const r = { pendents: pendents.length, enviats: 0, rebutjats: 0, dubtosos: 0 };
  let seguits = 0;
  for (const a of pendents.slice(0, max)) {
    if (seguits >= 3 || Date.now() > fins) break;
    if (!(await e.reservar(a.email, a.claus))) continue;
    const { assumpte, text } = textAvis(a, avui, e.baixa(a.email));
    const clau = `alerta/${a.conv.id}/${a.tipus}/${a.email}`.slice(0, 256);
    let estat = await e.enviar(a.email, assumpte, text, clau);
    if (estat === 'limit' || estat === 'dubtos') {
      const dubte = estat === 'dubtos';
      await e.esperar(2000);
      estat = await e.enviar(a.email, assumpte, text, clau);
      if (dubte && estat !== 'enviat') estat = 'dubtos'; // el primer intent potser sí que havia sortit
    }
    if (estat === 'enviat') { r.enviats++; seguits = 0; }
    else if (estat === 'dubtos') { r.dubtosos++; seguits++; }
    else { r.rebutjats++; await e.alliberar(a.email, a.claus); }
    await e.esperar(550); // Resend: 2 peticions per segon
  }
  return r;
}
