import type { Examen, Idioma } from './tipos';

const num = (n: number) => String(n).replace('.', ',');

/** Què cal per ser apte, en una frase i a partir de config/examens.json (C1: mínim en punts d'una àrea; B2: per parts; B1: només el total). */
export function requisitsApte(e: Examen, idioma: Idioma): string {
  const ca = idioma === 'ca'; const parts: string[] = [];
  if (e.aptoGlobal) parts.push(ca ? `${e.aptoGlobal} % del total` : `${e.aptoGlobal} % del total`);
  for (const a of e.arees) if (a.minimPunts && a.puntsMax) parts.push(ca ? `${num(a.minimPunts)} punts de ${a.puntsMax} a l'escrit` : `${num(a.minimPunts)} puntos de ${a.puntsMax} en el escrito`);
  if (e.parts.oral.minim) parts.push(ca ? `${e.parts.oral.minim} % a l'oral` : `${e.parts.oral.minim} % en el oral`);
  if (e.parts.escrita.minim) parts.push(ca ? `${e.parts.escrita.minim} % a la resta` : `${e.parts.escrita.minim} % en el resto`);
  return parts.join(ca ? ' i ' : ' y ');
}
