import 'server-only';
import type { Nivell, Tasca } from '../tipos';
import type { ErrorText } from './regles';
import { ESQUEMA, SISTEMA, encarrec, llegirAvaluacio, type Avaluacio } from './rubrica';

/** Petició al model: instruccions, cos i esquema JSON de la resposta. */
export type Peticio = { sistema: string; cos: string; esquema: Record<string, unknown> };

/** Avaluació per criteris de la rúbrica amb un model de llenguatge. Ordre: BSC (Salamandra/ALIA, endpoint compatible amb OpenAI, BSC_API_URL) →
 *  Anthropic (claude-sonnet-5-5 o ANTHROPIC_MODEL). Torna null si no hi ha proveïdor o si falla: aleshores no es posa cap nota. */
export type AvaluacioCriteris = Avaluacio & { model: string; tokensIn: number; tokensOut: number; ms: number };
type Resposta = { text: string; model: string; tokensIn: number; tokensOut: number };

export const hiHaLLM = () => !!(process.env.BSC_API_URL || process.env.ANTHROPIC_API_KEY);

async function viaBSC(p: Peticio, ms: number): Promise<Resposta | null> {
  if (!process.env.BSC_API_URL) return null;
  try {
    const model = process.env.BSC_MODEL ?? 'BSC-LT/salamandra-7b-instruct';
    const r = await fetch(`${process.env.BSC_API_URL.replace(/\/$/, '')}/v1/chat/completions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(process.env.BSC_API_KEY ? { Authorization: `Bearer ${process.env.BSC_API_KEY}` } : {}) },
      body: JSON.stringify({ model, messages: [{ role: 'system', content: p.sistema }, { role: 'user', content: p.cos }], temperature: 0.1, max_tokens: 3000, response_format: { type: 'json_schema', json_schema: { name: 'avaluacio', strict: true, schema: p.esquema } } }),
      signal: AbortSignal.timeout(ms),
    });
    if (!r.ok) { console.error('correccio: BSC', r.status); return null; }
    const j = await r.json();
    return { text: j.choices?.[0]?.message?.content ?? '', model, tokensIn: j.usage?.prompt_tokens ?? 0, tokensOut: j.usage?.completion_tokens ?? 0 };
  } catch (e) { console.error('correccio: BSC', (e as Error).message); return null; }
}

async function viaAnthropic(p: Peticio, ms: number): Promise<Resposta | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  try {
    const client = new Anthropic({ maxRetries: 1 });
    const r = await client.beta.messages.create({
      model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5',
      max_tokens: 10000, // el raonament també hi compta
      system: p.sistema,
      messages: [{ role: 'user', content: p.cos }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: p.esquema } },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    }, { signal: AbortSignal.timeout(ms) });
    if (r.stop_reason !== 'end_turn') { console.error('correccio: resposta incompleta', r.stop_reason, r._request_id); return null; }
    return { text: r.content.map((c) => (c.type === 'text' ? c.text : '')).join(''), model: r.model, tokensIn: r.usage.input_tokens, tokensOut: r.usage.output_tokens };
  } catch (e) {
    if (e instanceof Anthropic.APIError) console.error('correccio: Anthropic', e.status, e.name, e.requestID);
    else console.error('correccio: Anthropic', (e as Error).message);
    return null;
  }
}

/** Pregunta al primer proveïdor que doni una resposta vàlida segons `llegir`. Null si cap no en dona. */
export async function demanar<T>(p: Peticio, llegir: (brut: string) => T | null, msMax = 50000): Promise<(T & { model: string; tokensIn: number; tokensOut: number; ms: number }) | null> {
  const inici = Date.now();
  for (const via of [viaBSC, viaAnthropic]) {
    const resta = msMax - (Date.now() - inici);
    if (resta < 3000) break;
    // Amb dos proveïdors, el primer no pot esgotar tot el temps: si no respon, el segon n'ha de tenir prou per posar la nota.
    const r = await via(p, via === viaBSC && process.env.ANTHROPIC_API_KEY ? Math.min(resta, Math.round(msMax * 0.45)) : resta);
    if (!r) continue;
    const a = llegir(r.text);
    if (a) return { ...a, model: r.model, tokensIn: r.tokensIn, tokensOut: r.tokensOut, ms: Date.now() - inici };
    console.error('correccio: resposta no vàlida', r.model);
  }
  return null;
}

export const avaluarCriteris = (nivell: Nivell, tasca: Tasca | null, text: string, errorsSegurs: ErrorText[], idiomaExpl = 'ca', msMax = 50000): Promise<AvaluacioCriteris | null> =>
  demanar({ sistema: SISTEMA, cos: encarrec(nivell, tasca, text, errorsSegurs, idiomaExpl), esquema: ESQUEMA }, (brut) => llegirAvaluacio(brut, text), msMax);
