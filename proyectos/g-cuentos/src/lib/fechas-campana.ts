/** Víspera de Reyes (5 de enero) que sigue a la fecha límite del libro impreso para Reyes. */
export function visperaReyes(limiteTapaDura: string): string {
  const [anio, mes] = limiteTapaDura.split("-").map(Number);
  return `${mes === 1 ? anio : anio + 1}-01-05`;
}

/** true si el día límite (AAAA-MM-DD) aún no ha pasado. */
export const vigente = (limite: string, hoy = new Date().toISOString().slice(0, 10)) => hoy <= limite;
