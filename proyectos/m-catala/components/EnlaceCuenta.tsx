'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { hiHaSessio } from '@/lib/estat';

/** Enlace Entrar / Mi cuenta según haya sesión (la cabecera es estática). */
export default function EnlaceCuenta({ idioma, entrar, cuenta }: { idioma: string; entrar: string; cuenta: string }) {
  const [sesion, setSesion] = useState<boolean | null>(null);
  const ruta = usePathname(); // la capçalera no es torna a muntar en entrar o sortir: es mira la galeta a cada pàgina
  // Primer la galeta llegible (sense xarxa); després /api/yo confirma (la sessió pot haver caducat o estar revocada).
  useEffect(() => { setSesion(hiHaSessio()); }, [ruta]);
  useEffect(() => { if (!hiHaSessio()) return; fetch('/api/yo').then((r) => r.json()).then((j) => setSesion(!!j?.usuari)).catch(() => setSesion(false)); }, []);
  return <Link href={`/${idioma}/${sesion ? 'compte' : 'entrar'}`} className="inline-flex min-h-11 items-center rounded-[6px] px-2 text-tinta no-underline hover:bg-boli-tenue">{sesion ? cuenta : entrar}</Link>;
}
