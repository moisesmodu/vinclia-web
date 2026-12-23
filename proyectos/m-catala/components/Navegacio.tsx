'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Idioma } from '@/lib/tipos';
import { t } from '@/lib/i18n';
import { hiHaSessio } from '@/lib/estat';
import EnlaceCuenta from './EnlaceCuenta';
import CambioIdioma from './CambioIdioma';
import BarraMovil from './BarraMovil';

/** Pantalles d'app: qui hi és, practica. A la resta (portada, guies, preus…) qui no té sessió veu el menú de visitant. */
const esApp = (ruta: string) => /^\/(ca|es)\/(avui|practica|escriure|simulacre|oral|mapa|pla|compte)(\/|$)/.test(ruta);

export default function Navegacio({ idioma }: { idioma: Idioma }) {
  const d = t(idioma); const ruta = usePathname() || `/${idioma}`; const l = (s: string) => `/${idioma}${s}`;
  const [sessio, setSessio] = useState(false);
  useEffect(() => { setSessio(hiHaSessio()); }, [ruta]);
  const app = sessio || esApp(ruta);
  const enllac = (cami: string, nom: string, classe = 'hidden md:inline-flex') => {
    const actiu = ruta.startsWith(l(cami));
    return <Link key={cami} href={l(cami)} aria-current={actiu ? 'page' : undefined} className={`${classe} min-h-11 items-center rounded-[6px] px-2.5 no-underline hover:bg-boli-tenue ${actiu ? 'text-boli' : 'text-tinta'}`}>{nom}</Link>;
  };
  return (
    <>
      <nav className="flex items-center gap-0.5 text-[15px] font-semibold" aria-label="Principal">
        {app
          ? [enllac('/avui', d.nav.avui), enllac('/practica', d.nav.practica), enllac('/escriure', d.nav.escriure), enllac('/simulacre', d.nav.simulacre), enllac('/oral', d.nav.oral)]
          : [enllac('/convocatories', d.nav.convocatories), enllac('/guia', d.nav.guies), enllac('/simulacre', d.nav.simulacre)]}
        {enllac('/preus', d.nav.preus, 'inline-flex')}
        <EnlaceCuenta idioma={idioma} entrar={d.nav.entrar} cuenta={d.nav.compte} />
        <CambioIdioma idioma={idioma} />
        {app || /\/(comencar|diagnostic)/.test(ruta) ? null : <Link href={l('/comencar')} className="ml-2 hidden min-h-11 items-center rounded-[8px] bg-boli px-4 text-white no-underline transition-colors duration-150 hover:bg-boli-fosc lg:inline-flex">{d.nou.navCta}</Link>}
      </nav>
      {app ? <BarraMovil idioma={idioma} etiquetas={{ avui: d.nav.avui, practica: d.nav.practica, escriure: d.nav.escriure, simulacre: d.nav.simulacre, oral: d.nav.oral }} /> : null}
    </>
  );
}
