import type { Metadata } from 'next';
import Link from 'next/link';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import Logo from '@/components/Logo';
import Volat from '@/components/Volat';

export const metadata: Metadata = { title: 'Pàgina no trobada · Aprova', robots: { index: false, follow: true } };

/** 404 fora de /ca i /es: no sabem l'idioma, així que la pàgina parla en tots dos. */
export default function NoTrobat() {
  return (
    <html lang="ca">
      <body className="flex min-h-dvh flex-col">
        <main className="contenedor flex flex-1 flex-col justify-center py-10">
          <Link href="/ca" aria-label="Aprova"><Logo alto={30} /></Link>
          <Volat mida={88} postura="content" className="mt-10" />
          <h1 className="mt-6">Aquesta pàgina no existeix</h1>
          <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed text-secundari">Pot ser que l&apos;adreça tingui una errada o que l&apos;hàgim mogut de lloc.</p>
          <p className="mt-1 max-w-[46ch] text-[17px] leading-relaxed text-secundari" lang="es">Esta página no existe: puede que la dirección tenga una errata o que la hayamos movido.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="boton-primari" href="/ca">Anar a l&apos;inici</Link><Link className="boton-sec" href="/es" lang="es" hrefLang="es">Ir al inicio en castellano</Link></div>
        </main>
      </body>
    </html>
  );
}
