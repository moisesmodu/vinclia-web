/** Script de Umami (analítica propia, sin cookies). No pinta nada si faltan las variables de construcción. */
export function Medicion() {
  const src = process.env.NEXT_PUBLIC_UMAMI_SRC;
  const id = process.env.NEXT_PUBLIC_UMAMI_ID;
  return src && id ? <script defer src={src} data-website-id={id} /> : null;
}
