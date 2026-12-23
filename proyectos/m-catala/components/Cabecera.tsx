import Link from 'next/link';
import type { Idioma } from '@/lib/tipos';
import marca from '@/config/marca.json';
import Logo from './Logo';
import Navegacio from './Navegacio';

export default function Cabecera({ idioma }: { idioma: Idioma }) {
  return (
    <>
      <a href="#contingut" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-[6px] focus:bg-paper focus:px-3 focus:py-2">{idioma === 'ca' ? 'Anar al contingut' : 'Ir al contenido'}</a>
      <header className="sticky top-0 z-20 border-b border-linia bg-paper">
        <div className="contenedor-portada flex h-14 items-center gap-1">
          <Link href={`/${idioma}`} className="mr-auto inline-flex min-h-11 items-center no-underline" aria-label={marca.nombre}><Logo alto={28} /></Link>
          <Navegacio idioma={idioma} />
        </div>
      </header>
    </>
  );
}
