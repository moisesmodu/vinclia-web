'use client';
import { useEffect, useState } from 'react';
import type { Regla } from '../tipos';

let promesa: Promise<Record<string, Regla>> | null = null;
/** Fitxes de gramàtica, demanades un sol cop. Fins que arriben (o si fallen) l'objecte és buit i la pantalla funciona sense elles. */
export function useRegles(): Record<string, Regla> {
  const [regles, setRegles] = useState<Record<string, Regla>>({});
  useEffect(() => {
    let viu = true;
    promesa ??= fetch('/api/regles').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    promesa.then((x) => { if (viu) setRegles(x); }).catch(() => { promesa = null; });
    return () => { viu = false; };
  }, []);
  return regles;
}
