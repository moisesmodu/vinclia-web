import Link from 'next/link';

/** Fila de llista que porta a una pantalla: títol, una línia de detall i la fletxa. */
export default function Fila({ href, titol, detall, extra, lang }: { href: string; titol: string; detall?: string; extra?: string; lang?: string }) {
  return (
    <Link href={href} className="group flex items-center justify-between gap-4 py-4 no-underline">
      <span className="min-w-0"><span className="block text-[18px] font-bold leading-snug group-hover:text-boli" lang={lang}>{titol}</span>{detall ? <span className="mt-1 block text-[15px] text-secundari">{detall}</span> : null}</span>
      <span className="flex shrink-0 items-center gap-3">{extra ? <span className="tab hidden text-[14px] text-secundari sm:inline">{extra}</span> : null}<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-terciari group-hover:text-boli"><path d="M9 6l6 6-6 6" /></svg></span>
    </Link>
  );
}
