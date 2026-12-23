import { db, hayDb } from '@/lib/db';
import { json, error } from '@/lib/http';
import { enviarCorreo, enviarCorreuDetall, hayCorreo } from '@/lib/correo';
import { enllacBaixa, igualSegur } from '@/lib/auth';
import { enviarAvisos } from '@/lib/alertes';
import { avuiISO } from '@/lib/motor/ratxa';
import { convocatories, pais, preu, urlBase } from '@/lib/datos';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/** Alertes d'inscripció (lib/alertes.ts). Un error aquí no atura els altres correus del dia. */
async function alertesInscripcio(base: string, fins: number) {
  try {
    const files = await db.alerta.findMany({ select: { email: true, nivell: true, idioma: true, avisos: true }, orderBy: { creat: 'asc' } });
    return await enviarAvisos(files, convocatories, avuiISO(), {
      reservar: async (email, claus) => (await db.alerta.updateMany({ where: { email, NOT: { avisos: { hasSome: claus } } }, data: { avisos: { push: claus }, enviat: new Date() } })).count > 0,
      alliberar: async (email, claus) => { await db.$executeRaw`UPDATE "Alerta" SET "avisos" = ARRAY(SELECT x FROM unnest("avisos") x WHERE x <> ALL(${claus})) WHERE "email" = ${email}`; },
      enviar: enviarCorreuDetall,
      baixa: (email) => enllacBaixa(base, email),
      esperar: (ms) => new Promise((r) => setTimeout(r, ms)),
    }, { fins });
  } catch (e) {
    console.error('cron: alertes', e);
    return { error: true };
  }
}

/** Tasca diària (cron de Coolify): correus de la prova de 7 dies (dia 5, «et queden 2 dies»; dia 8, «la prova ha acabat») avís de renovació
 *  15 dies abans de cada cobrament i alertes d'inscripció. Cada correu s'envia una sola vegada (camps correuProva5, correuProva8 i avisRenovacio). Protegit amb CRON_SECRET (capçalera Authorization: Bearer). */
export async function GET(req: Request) {
  const clau = process.env.CRON_SECRET;
  if (!clau || !igualSegur(req.headers.get('authorization') ?? '', `Bearer ${clau}`)) return error('no autoritzat', 401);
  if (!hayDb() || !hayCorreo()) return json({ ok: true, enviats: 0, motiu: 'sense base de dades o sense correu' });
  const ara = Date.now(); const dia = 86400000; const base = urlBase();
  const aviso = await db.usuari.findMany({ where: { correuProva5: null, provaFins: { gt: new Date(ara + 1.5 * dia), lte: new Date(ara + 2.5 * dia) }, subscripcioEstat: null, passiFins: null }, take: 200 });
  const acabats = await db.usuari.findMany({ where: { correuProva8: null, provaFins: { lt: new Date(ara), gt: new Date(ara - 30 * dia) }, subscripcioEstat: null, passiFins: null }, take: 200 });
  let enviats = 0;
  for (const u of aviso) {
    const ca = u.idioma !== 'es';
    const text = ca
      ? `Hola,\n\nEt queden 2 dies de prova a Aprova amb tot obert (sessió completa, simulacres, correccions i oral). Després, la minisessió i el repàs dels errors continuen sent gratis.\n\nSi vols continuar amb tot fins a la teva prova, el passi de convocatòria costa 24,99 € un sol cop: ${base}/ca/preus\n\nAprova\n\nPer no rebre més avisos: ${enllacBaixa(base, u.email)}`
      : `Hola,\n\nTe quedan 2 días de prueba en Aprova con todo abierto (sesión completa, simulacros, correcciones y oral). Después, la minisesión y el repaso de errores siguen siendo gratis.\n\nSi quieres seguir con todo hasta tu prueba, el pase de convocatoria cuesta 24,99 € una sola vez: ${base}/es/preus\n\nAprova\n\nPara no recibir más avisos: ${enllacBaixa(base, u.email)}`;
    if (await enviarCorreo(u.email, ca ? 'Et queden 2 dies de prova' : 'Te quedan 2 días de prueba', text)) { await db.usuari.update({ where: { id: u.id }, data: { correuProva5: new Date() } }); enviats++; }
  }
  for (const u of acabats) {
    const ca = u.idioma !== 'es';
    const text = ca
      ? `Hola,\n\nLa prova de 7 dies ha acabat. La minisessió de 2 minuts i el repàs dels teus errors continuen gratis: ${base}/ca/avui\n\nPer tornar a tenir la sessió completa, els simulacres, les correccions i l'oral fins a la teva prova: passi de convocatòria, 24,99 € un sol cop, o 9,99 € al mes. ${base}/ca/preus\n\nAprova\n\nPer no rebre més avisos: ${enllacBaixa(base, u.email)}`
      : `Hola,\n\nLa prueba de 7 días ha terminado. La minisesión de 2 minutos y el repaso de tus errores siguen gratis: ${base}/es/avui\n\nPara volver a tener la sesión completa, los simulacros, las correcciones y el oral hasta tu prueba: pase de convocatoria, 24,99 € una sola vez, o 9,99 € al mes. ${base}/es/preus\n\nAprova\n\nPara no recibir más avisos: ${enllacBaixa(base, u.email)}`;
    if (await enviarCorreo(u.email, ca ? 'La teva prova ha acabat' : 'Tu prueba ha terminado', text)) { await db.usuari.update({ where: { id: u.id }, data: { correuProva8: new Date() } }); enviats++; }
  }
  const renoven = (await db.usuari.findMany({ where: { subscripcioEstat: { in: ['active', 'trialing'] }, subscripcioId: { not: null }, cancelaAlFinal: false, subscripcioFins: { gt: new Date(ara), lte: new Date(ara + 15 * dia) } }, take: 500 })).filter((u) => u.avisRenovacio?.getTime() !== u.subscripcioFins!.getTime());
  for (const u of renoven) {
    const ca = u.idioma !== 'es';
    const p = pais.planes.find((x) => x.id === u.pla);
    if (!p) continue;
    const quan = u.subscripcioFins!.toLocaleDateString(ca ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
    const text = ca
      ? `Hola,\n\nEl ${quan} es renova la teva subscripció ${p.id === 'anual' ? 'anual' : 'mensual'} d'Aprova: ${preu(p.importe)}, IVA inclòs.\n\nSi vols continuar, no has de fer res. Si no, cancel·la-la amb un clic abans d'aquest dia: ${base}/ca/compte\n\nAprova`
      : `Hola,\n\nEl ${quan} se renueva tu suscripción ${p.id === 'anual' ? 'anual' : 'mensual'} de Aprova: ${preu(p.importe)}, IVA incluido.\n\nSi quieres seguir, no tienes que hacer nada. Si no, cancélala con un clic antes de ese día: ${base}/es/compte\n\nAprova`;
    if (await enviarCorreo(u.email, ca ? `La teva subscripció es renova el ${quan}` : `Tu suscripción se renueva el ${quan}`, text)) { await db.usuari.update({ where: { id: u.id }, data: { avisRenovacio: u.subscripcioFins } }); enviats++; }
  }
  const alertes = await alertesInscripcio(base, ara + 270_000);
  return json({ ok: true, enviats, avis: aviso.length, acabats: acabats.length, renoven: renoven.length, alertes });
}
