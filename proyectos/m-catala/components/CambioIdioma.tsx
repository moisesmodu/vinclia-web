'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import type { Idioma } from '@/lib/tipos';
import { otro, t } from '@/lib/i18n';

export default function CambioIdioma({ idioma }: { idioma: Idioma }) {
  const ruta = usePathname() || `/${idioma}`;
  const o = otro(idioma);
  const destino = ruta.replace(new RegExp(`^/${idioma}(?=/|$)`), `/${o}`);
  return <Link href={destino} className="inline-flex min-h-11 items-center rounded-[6px] px-2 text-[14px] text-secundari no-underline hover:text-tinta" hrefLang={o} lang={o}>{t(idioma).comu.idioma}</Link>;
}
