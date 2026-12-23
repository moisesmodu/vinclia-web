import { BANC } from '@/lib/datos';

/** Fitxes de gramàtica en sis idiomes. Són públiques i no canvien fins a la publicació següent; a part perquè no pesin a cada pàgina. */
export const dynamic = 'force-static';
export const GET = () => Response.json(BANC.regles, { headers: { 'Cache-Control': 'public, max-age=3600' } });
