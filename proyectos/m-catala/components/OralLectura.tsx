'use client';
import type { Idioma, LecturaOral, So } from '@/lib/tipos';
import { useEstat } from '@/lib/estat';
import Oral from './Oral';

/** La lectura en veu alta, amb els textos del nivell de cadascú. */
export default function OralLectura({ idioma, lectures, sons }: { idioma: Idioma; lectures: LecturaOral[]; sons: So[] }) {
  const [estat] = useEstat();
  return estat ? <Oral idioma={idioma} lectures={lectures} sons={sons} nivell={estat.perfil?.nivell ?? 'C1'} /> : null;
}
