import type { Examen, Idioma } from '../tipos';
import type { ResultatDiagnostic } from './diagnostic';

/** «Àrea 2 · Ús de la llengua» → «a l'àrea 2 (ús de la llengua)»; «Comprensió oral» → «a la comprensió oral». */
export function aArea(nom: string, ca: boolean): string {
  const n = nom.toLowerCase().replace(/ · (.*)$/, ' ($1)');
  if (ca) return /^[aàeèéiíoòóuúh]/.test(n) ? `a l'${n}` : `a la ${n}`;
  return /^(área|uso)/.test(n) ? `en el ${n}` : `en la ${n}`;
}

/** Una frase que diu què vol dir la probabilitat i què fer: la condició que més limita (part sota mínim, àrea sota mínim o global).
 *  Només compta el que s'ha mesurat: les àrees `estimada` no limiten mai i, si l'oral no s'ha mesurat (`oralMesurat` false o, en
 *  resultats antics sense el camp, oral estimada), la frase ho diu i parla de la part escrita. */
export function fraseResultat(r: ResultatDiagnostic, ex: Examen, idioma: Idioma, nomArea: (id: string) => string, nomPunt: (id: string) => string): string {
  const ca = idioma === 'ca';
  const oralMesurat = r.oralMesurat ?? !r.arees.some((a) => a.id === 'oral' && a.estimada);
  const limitants: { a: string; falta: number }[] = [];
  for (const p of ['escrita', 'oral'] as const) {
    const x = r.parts[p];
    if (x.estimada || (p === 'oral' && !oralMesurat)) continue;
    if (x.minim !== null && x.nota < x.minim) limitants.push({ a: ca ? (p === 'oral' ? "a l'oral" : 'a la part escrita') : (p === 'oral' ? 'en el oral' : 'en la parte escrita'), falta: x.minim - x.nota });
  }
  for (const a of r.arees) if (!a.estimada && a.minim !== undefined && a.nota < a.minim) limitants.push({ a: aArea(nomArea(a.id), ca), falta: a.minim - a.nota });
  if (ex.aptoGlobal) {
    const global = oralMesurat ? r.global : (r.globalEscrit ?? r.global);
    if (global < ex.aptoGlobal) limitants.push({ a: ca ? 'a la nota global' : 'en la nota global', falta: ex.aptoGlobal - global });
  }
  const feble = r.febles[0] ? nomPunt(r.febles[0].punt).toLowerCase() : (ca ? "l'ús de la llengua" : 'el uso de la lengua');
  // L'expressió escrita no s'ha pogut mesurar (text no enviat o corrector no disponible): amb la resta no es pot dir que s'aprovaria.
  const escrit = r.arees.find((a) => a.id === 'escrit');
  if (!limitants.length && escrit?.estimada) {
    const pes = Math.round(escrit.pes);
    return ca ? `Vas bé en el que hem mesurat, però falta l'expressió escrita, que val el ${pes} % de la nota. Fes una redacció per saber si aprovaries. Comença per ${feble}.` : `Vas bien en lo que hemos medido, pero falta la expresión escrita, que vale el ${pes} % de la nota. Haz una redacción para saber si aprobarías. Empieza por ${feble}.`;
  }
  // Tots els mínims justos: amb una mica de mala sort se suspèn, i «avui aprovaries» contradiria la probabilitat.
  if (!limitants.length && r.probabilitat < 60) {
    const de = oralMesurat ? '' : (ca ? ' a la part escrita' : ' en la parte escrita');
    return ca ? `Estàs just al límit${de}: arribes als mínims, però sense marge. El que més et pot fer caure: ${feble}.` : `Estás justo en el límite${de}: llegas a los mínimos, pero sin margen. Lo que más te puede hacer caer: ${feble}.`;
  }
  if (!limitants.length) {
    if (oralMesurat) return ca ? `Avui aprovaries. El que més et pot fer caure: ${feble}. El pla ho consolida.` : `Hoy aprobarías. Lo que más te puede hacer caer: ${feble}. El plan lo consolida.`;
    return ca ? `Avui aprovaries la part escrita. El que més et pot fer caure: ${feble}. El pla ho consolida.` : `Hoy aprobarías la parte escrita. Lo que más te puede hacer caer: ${feble}. El plan lo consolida.`;
  }
  const pitjor = limitants.sort((a, b) => b.falta - a.falta)[0];
  const punts = Math.max(1, Math.ceil(pitjor.falta));
  const falten = ca ? (punts === 1 ? 'et falta 1 punt' : `et falten ${punts} punts`) : (punts === 1 ? 'te falta 1 punto' : `te faltan ${punts} puntos`);
  const que = oralMesurat ? '' : (ca ? ' la part escrita' : ' la parte escrita');
  if (r.probabilitat >= 40) return ca ? `Estàs a prop d'aprovar${que}: ${falten} ${pitjor.a}. Comença per ${feble}.` : `Estás cerca de aprobar${que}: ${falten} ${pitjor.a}. Empieza por ${feble}.`;
  return ca ? `Avui no aprovaries${que}: ${falten} ${pitjor.a}. La sessió d'avui ataca ${feble}.` : `Hoy no aprobarías${que}: ${falten} ${pitjor.a}. La sesión de hoy ataca ${feble}.`;
}
