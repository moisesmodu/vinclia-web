/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // El contenido de pago se lee del disco en el servidor: hay que incluirlo en la función de Vercel
  outputFileTracingIncludes: { '/api/banco': ['./content/i18n/**'], '/[locale]/preguntas/[id]': ['./content/i18n/es.json'] },
  // El gancho /nuevo-en-espana apunta a la web real de N (tuspapeles.app) con utm para medir la venta cruzada.
  async redirects() {
    return [
      // Convocatoria pasada: su guía lleva a la de enero de 2027.
      { source: '/es/guia/examen-ccse-noviembre-2026', destination: '/es/guia/inscripcion-ccse-enero-2027', permanent: true },
      { source: '/nuevo-en-espana', destination: 'https://tuspapeles.app/es/guias/nacionalidad?utm_source=a-ccse&utm_medium=cruzada&utm_campaign=enlace', permanent: true },
    ];
  },
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/.well-known/assetlinks.json', headers: [{ key: 'Content-Type', value: 'application/json' }] },
    ];
  },
};
export default nextConfig;
