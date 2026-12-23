'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Volat from '@/components/Volat';

/** 404 dins de la web: conserva la capçalera, el peu i l'idioma. */
export default function NoTrobat() {
  const ca = !(usePathname() || '').startsWith('/es'); const l = (r: string) => `/${ca ? 'ca' : 'es'}${r}`;
  return (
    <div className="contenedor py-14">
      <Volat mida={88} postura="content" />
      <h1 className="mt-6">{ca ? 'Aquesta pàgina no existeix' : 'Esta página no existe'}</h1>
      <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed text-secundari">{ca ? 'Pot ser que l\'adreça tingui una errada o que l\'hàgim mogut de lloc.' : 'Puede que la dirección tenga una errata o que la hayamos movido de sitio.'}</p>
      <div className="mt-8 flex flex-wrap gap-3"><Link className="boton-primari" href={l('')}>{ca ? 'Anar a l\'inici' : 'Ir al inicio'}</Link><Link className="boton-sec" href={l('/guia')}>{ca ? 'Veure les guies' : 'Ver las guías'}</Link></div>
    </div>
  );
}
