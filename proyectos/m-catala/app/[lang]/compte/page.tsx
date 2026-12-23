import { redirect } from 'next/navigation';
import Link from 'next/link';
import AccionsCompte from '@/components/AccionsCompte';
import { esIdioma, t } from '@/lib/i18n';
import { usuariActual } from '@/lib/auth';
import { modoPago } from '@/lib/pagos';
import type { Idioma } from '@/lib/tipos';
import type { Metadata } from 'next';
import { meta } from '@/lib/meta';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> { const { lang } = await params; const l = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(l); return meta(l, '/compte', d.compte.titol, d.nav.compte, { noIndex: true }); }
export const dynamic = 'force-dynamic';

export default async function Pagina({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ pagat?: string; ja?: string }> }) {
  const { lang } = await params; const idioma = (esIdioma(lang) ? lang : 'ca') as Idioma; const d = t(idioma).compte; const sp = await searchParams;
  const u = await usuariActual(); if (!u) redirect(`/${idioma}/entrar?seguent=/${idioma}/compte`);
  const viva = (x: Date | null) => !!x && x.getTime() > Date.now();
  const data = (x: Date) => x.toLocaleDateString(idioma === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
  const subscrit = ['active', 'trialing', 'past_due', 'demo', 'canceled'].includes(u.subscripcioEstat ?? '') && viva(u.subscripcioFins);
  const noRenova = u.cancelaAlFinal || u.subscripcioEstat === 'canceled';
  const avis = sp.pagat === 'demo' ? d.demo : sp.pagat === 'pendent' ? d.pendent : sp.pagat ? d.pagat : sp.ja ? d.ja : '';
  // Cada via d'accés amb la seva data: poden conviure (passi i, després, subscripció).
  const files = [
    subscrit ? [`${d.subscripcio}${u.pla ? `, ${(t(idioma).preus.plans[u.pla] ?? u.pla).toLowerCase()}` : ''}`, `${noRenova ? d.cancelada : d.renova} ${data(u.subscripcioFins!)}`] : null,
    viva(u.passiFins) ? [d.passi, `${d.fins} ${data(u.passiFins!)}`] : null,
    !subscrit && !viva(u.passiFins) && viva(u.provaFins) ? [d.prova, `${d.fins} ${data(u.provaFins!)}`] : null,
  ].filter((x): x is [string, string] => !!x);
  return (
    <div className="contenedor max-w-xl py-8">
      <h1>{d.titol}</h1>
      {avis ? <p className={`mt-4 rounded-[8px] p-3 text-[16px] ${sp.pagat && sp.pagat !== 'pendent' ? 'bg-apte-tenue' : 'bg-marcador-tenue'}`} role="status">{avis}</p> : null}
      <div className="full mt-5">
        <p className="text-[15px] text-secundari">{u.email}</p>
        {files.map(([nom, quan]) => <p key={nom} className="mt-3"><span className="ample block text-[20px]">{nom}</span><span className="text-[16px] text-secundari">{quan}</span></p>)}
        {!files.length ? <p className="mt-3 text-[16px]">{d.acabada}</p> : null}
        {!subscrit && !viva(u.passiFins) ? <Link className="boton-primari mt-4" href={`/${idioma}/preus`}>{d.triar}</Link> : null}
        <AccionsCompte idioma={idioma} cancelaAlFinal={u.cancelaAlFinal} premium={subscrit && u.subscripcioEstat !== 'canceled'} teStripe={modoPago() === 'stripe' && !!u.stripeCustomerId} />
      </div>
    </div>
  );
}
