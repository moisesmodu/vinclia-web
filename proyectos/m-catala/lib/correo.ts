import 'server-only';
import marca from '@/config/marca.json';

/** Correo transaccional con Resend (DESPLIEGUES.md §3.4). Sin RESEND_API_KEY no envía y devuelve false. Tiempo máximo 8 s. */
export const hayCorreo = () => !!process.env.RESEND_API_KEY;

/** 'limit': Resend pide ir más despacio (no enviado). 'dubtos': no se sabe si ha salido (se agotó el tiempo o error 5xx). */
export type ResultatCorreu = 'enviat' | 'rebutjat' | 'limit' | 'dubtos';

/** Con `clau`, Resend ignora durante 24 horas una segunda petición con la misma clave: así se puede reintentar un envío dudoso sin duplicarlo. */
export async function enviarCorreuDetall(para: string, asunto: string, texto: string, clau?: string): Promise<ResultatCorreu> {
  if (!process.env.RESEND_API_KEY) return 'rebutjat';
  const de = process.env.CORREO_REMITENTE || `${marca.nombre} <noreply@numimates.com>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(clau ? { 'Idempotency-Key': clau } : {}) },
      body: JSON.stringify({ from: de, to: [para], subject: asunto, text: texto, reply_to: process.env.LEGAL_EMAIL || 'hola@numimates.com' }),
      signal: AbortSignal.timeout(8000),
    });
    if (r.ok) return 'enviat';
    console.error('correo', r.status);
    return r.status === 429 ? 'limit' : r.status >= 500 || r.status === 409 ? 'dubtos' : 'rebutjat';
  } catch (e) {
    console.error('correo', e);
    const codi = (e as { cause?: { code?: string } }).cause?.code;
    return codi === 'ENOTFOUND' || codi === 'ECONNREFUSED' ? 'rebutjat' : 'dubtos'; // sin conexión no ha llegado a salir
  }
}

export const enviarCorreo = async (para: string, asunto: string, texto: string): Promise<boolean> => (await enviarCorreuDetall(para, asunto, texto)) === 'enviat';
