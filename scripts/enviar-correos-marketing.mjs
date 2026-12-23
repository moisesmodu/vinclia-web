#!/usr/bin/env node
// Envía por Resend los correos de marketing ya aprobados en marketing/APROBAR.md y deja el registro en
// marketing/ENVIADOS.md. Uso: node scripts/enviar-correos-marketing.mjs <archivo.json> [--simular]
// El JSON es una lista de { id, para, de, responderA, asunto, texto }. Necesita RESEND_API_KEY.
// Remitentes válidos: dominios verificados en Resend (numimates.com, ccsefacil.com, tuspapeles.app, oposita.digital,
// lunilla.cat). Respuesta siempre a hola@numimates.com (SESIONES.md, «Correo de contacto»).
import fs from 'node:fs';

const [archivo, flag] = process.argv.slice(2);
const simular = flag === '--simular';
if (!archivo) { console.error('Uso: node scripts/enviar-correos-marketing.mjs <archivo.json> [--simular]'); process.exit(2); }
if (!process.env.RESEND_API_KEY && !simular) { console.error('Falta RESEND_API_KEY'); process.exit(2); }
const correos = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const hoy = new Date().toISOString().slice(0, 10);
const filas = [];

// Candado contra duplicados: del 25/11 al 21/12/2026 la ronda diaria reenvió ocho veces los mismos correos porque su
// registro no llegaba a git. La fuente de verdad es el historial de Resend; si no se puede leer, no se envía nada.
async function yaEnviados() {
  const vistos = new Set();
  let after = '';
  for (let i = 0; i < 50; i++) {
    const r = await fetch(`https://api.resend.com/emails?limit=100${after ? `&after=${after}` : ''}`, { headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` } });
    if (!r.ok) throw new Error(`no se puede leer el historial de Resend (${r.status})`);
    const j = await r.json();
    for (const e of j.data) for (const d of e.to) vistos.add(clave(d, e.subject));
    if (!j.has_more || !j.data.length) return vistos;
    after = j.data.at(-1).id;
    await new Promise((res) => setTimeout(res, 600));
  }
  throw new Error('historial de Resend demasiado largo para comprobarlo entero');
}
const clave = (para, asunto) => `${para.trim().toLowerCase()}|${asunto.trim()}`;
let vistos = new Set();
if (process.env.RESEND_API_KEY) {
  try { vistos = await yaEnviados(); } catch (e) { console.error(`No se envía nada: ${e.message}`); process.exit(3); }
}
// Resend solo conserva una parte del historial: también cuenta lo anotado en el registro.
const REGISTRO = new URL('../marketing/ENVIADOS.md', import.meta.url);
const anotado = fs.existsSync(REGISTRO) ? fs.readFileSync(REGISTRO, 'utf8') : '';

for (const c of correos) {
  if (vistos.has(clave(c.para, c.asunto)) || anotado.includes(`| ${c.para} | ${c.asunto} |`)) { console.log(`ya enviado, se omite: ${c.id} → ${c.para}`); continue; }
  const cuerpo = { from: c.de, to: [c.para], reply_to: c.responderA || 'hola@numimates.com', subject: c.asunto, text: c.texto };
  if (simular) { console.log(`[simulación] ${c.id} → ${c.para} · ${c.asunto}`); filas.push(`| ${hoy} | ${c.id} | ${c.para} | ${c.asunto} | simulado |`); continue; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json().catch(() => ({}));
  if (r.ok) { console.log(`enviado ${c.id} → ${c.para} (${j.id})`); filas.push(`| ${hoy} | ${c.id} | ${c.para} | ${c.asunto} | enviado · ${j.id} |`); }
  else { console.error(`ERROR ${c.id} → ${c.para}: ${r.status} ${JSON.stringify(j)}`); filas.push(`| ${hoy} | ${c.id} | ${c.para} | ${c.asunto} | error ${r.status} |`); }
  await new Promise((res) => setTimeout(res, 600));
}
const registro = REGISTRO;
if (!fs.existsSync(registro)) fs.writeFileSync(registro, '# Correos enviados (registro automático)\n\n| Fecha | Pieza | Destinatario | Asunto | Resultado |\n|---|---|---|---|---|\n');
if (filas.length && !simular) fs.appendFileSync(registro, filas.join('\n') + '\n');
console.log(`${filas.length} correos ${simular ? 'simulados' : 'procesados'}`);
