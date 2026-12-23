'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Si una pantalla falla, es diu i es pot reintentar: el progrés és al navegador i no es perd. */
export default function ErrorPantalla({ error, reset }: { error: Error; reset: () => void }) {
  const ca = !(usePathname() || '').startsWith('/es');
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="contenedor py-14" role="alert">
      <h1>{ca ? 'Aquesta pantalla ha fallat' : 'Esta pantalla ha fallado'}</h1>
      <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed text-secundari">{ca ? 'El teu progrés està guardat. Torna-ho a provar i, si continua fallant, escriu-nos.' : 'Tu progreso está guardado. Vuelve a intentarlo y, si sigue fallando, escríbenos.'}</p>
      <div className="mt-8 flex flex-wrap gap-3"><button type="button" className="boton-primari" onClick={reset}>{ca ? 'Tornar-ho a provar' : 'Volver a intentarlo'}</button><Link className="boton-sec" href={`/${ca ? 'ca' : 'es'}/contacte`}>{ca ? 'Contacte' : 'Contacto'}</Link></div>
    </div>
  );
}
