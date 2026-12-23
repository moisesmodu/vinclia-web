/**
 * Medición propia con Umami en nuestro servidor (sin cookies). La página carga el script solo si la construcción
 * lleva NEXT_PUBLIC_UMAMI_SRC y NEXT_PUBLIC_UMAMI_ID; sin ellas, medir() no hace nada.
 */
type Umami = { track: (nombre: string, datos?: Record<string, unknown>) => void };

export function medir(nombre: string, datos?: Record<string, string | number | boolean | null>) {
  try {
    (window as unknown as { umami?: Umami }).umami?.track(nombre, datos);
  } catch {}
}
