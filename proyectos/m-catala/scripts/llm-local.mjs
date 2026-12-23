#!/usr/bin/env node
// Només per provar en local sense clau d'API: un endpoint compatible amb OpenAI que respon amb el CLI `claude` de l'ordinador.
//   node scripts/llm-local.mjs            → http://127.0.0.1:8790
//   BSC_API_URL=http://127.0.0.1:8790 npm run dev
// Mai en producció: allà el model es crida amb ANTHROPIC_API_KEY (lib/correccio/llm.ts).
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
const PORT = Number(process.env.PORT ?? 8790);
const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5';

function claude({ system, user, schema }) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', MODEL, '--effort', 'medium', '--system-prompt', system, '--tools', '', '--setting-sources', '', '--strict-mcp-config', '--no-session-persistence', '--output-format', 'json', ...(schema ? ['--json-schema', JSON.stringify(schema)] : [])];
    const p = spawn('claude', args, { cwd: os.tmpdir(), stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (c) => { try { const j = JSON.parse(out); if (j.is_error) throw new Error(j.result); resolve(j); } catch (e) { reject(new Error(`claude (${c}): ${err.slice(0, 300) || e.message}`)); } });
    p.stdin.end(user);
  });
}

http.createServer((req, res) => {
  let cos = '';
  req.on('data', (d) => (cos += d));
  req.on('end', async () => {
    try {
      const b = JSON.parse(cos);
      const j = await claude({ system: b.messages.find((m) => m.role === 'system')?.content ?? '', user: b.messages.filter((m) => m.role === 'user').map((m) => m.content).join('\n'), schema: b.response_format?.json_schema?.schema });
      const content = j.structured_output ? JSON.stringify(j.structured_output) : j.result;
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ choices: [{ message: { content } }], usage: { prompt_tokens: j.usage?.input_tokens ?? 0, completion_tokens: j.usage?.output_tokens ?? 0 } }));
    } catch (e) { console.error(e.message); res.writeHead(502).end(e.message); }
  });
}).listen(PORT, '127.0.0.1', () => console.log(`llm-local: http://127.0.0.1:${PORT} (${MODEL})`));
