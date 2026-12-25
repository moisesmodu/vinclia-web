import type { Idioma } from './tipos';
import dades from '@/contenido/videos.json';

/** Vídeos de les guies: el fitxer és a public/video (mp4 lleuger i portada jpg). contenido/videos.json diu a quina guia va cada un. */
export type VideoGuia = { fitxer: string; idioma: Idioma; titol: string; descripcio: string; segons: number; data: string; transcripcio: string };
type Entrada = Record<Idioma, VideoGuia>;
export const videoDeGuia = (slug: string, idioma: Idioma): VideoGuia | null => (dades as unknown as Record<string, Entrada>)[slug]?.[idioma] ?? null;
