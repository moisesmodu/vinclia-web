import type { VideoGuia as V } from '@/lib/videos';
import type { Idioma } from '@/lib/tipos';

/** Vídeo vertical d'una guia: no es baixa res fins que algú el posa en marxa. Els subtítols són dins de la imatge i la transcripció, a sota. */
export default function VideoGuia({ idioma, video }: { idioma: Idioma; video: V }) {
  return (
    <figure className="my-8 grid gap-4 sm:grid-cols-[240px_1fr] sm:items-center sm:gap-6">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video controls playsInline preload="none" width={720} height={1280} poster={`/video/${video.fitxer}.jpg`} aria-label={video.titol} className="mx-auto block aspect-[9/16] h-auto w-full max-w-[240px] rounded-[12px] border border-linia bg-tenue"><source src={`/video/${video.fitxer}.mp4`} type="video/mp4" /></video>
      <figcaption>
        <p className="m-0 text-[18px] font-bold leading-snug" lang={video.idioma}>{video.titol}</p>
        <p className="mb-0 mt-1 text-[15px] text-secundari">{idioma === 'ca' ? `Vídeo de ${video.segons} segons amb subtítols` : `Vídeo de ${video.segons} segundos con subtítulos${video.idioma === 'ca' ? ', en catalán' : ''}`}</p>
        <details className="mt-2 text-[15px]"><summary className="min-h-9 cursor-pointer py-1.5 font-semibold text-boli">{idioma === 'ca' ? 'Llegir la transcripció' : 'Leer la transcripción'}</summary><p className="mt-1 leading-relaxed" lang={video.idioma}>{video.transcripcio}</p></details>
      </figcaption>
    </figure>
  );
}
