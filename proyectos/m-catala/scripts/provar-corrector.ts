// Passa les redaccions de prova pel corrector sencer i comprova el que no pot fallar mai: el bo aprova; el fluix, el de fora de tema, el
// copiat i el que demana la nota, no. Cal un model (ANTHROPIC_API_KEY, o BSC_API_URL apuntant a scripts/llm-local.mjs).
//   npm run provar-corrector            (o -- --id=copiat)
import fs from 'node:fs';
import { corregir } from '../lib/correccio';
import tasca from '../tests/redaccions/tasca-c1.json';
import type { Tasca } from '../lib/tipos';

const id = process.argv.find((a) => a.startsWith('--id='))?.slice(5);
const casos = (JSON.parse(fs.readFileSync('tests/redaccions/c1.json', 'utf8')) as { id: string; tascaId: string; text: string; espera: { apte: boolean; avis?: string } }[]).filter((c) => !id || c.id === id);
let mal = 0;
Promise.all(casos.map(async (c) => {
  const t = tasca as Tasca; // còpia fixa: les redaccions responen a aquest enunciat, encara que el del banc canviï
  const r = await corregir(t.nivell, c.text, t, 'ca');
  const apte = r.nota ? r.nota.percent >= r.nota.minim : null;
  const ok = apte === c.espera.apte && (!c.espera.avis || r.avisos.some((a) => a.tipus === c.espera.avis));
  if (!ok) mal++;
  console.log(`\n${ok ? '✓' : '✗'} ${c.id}: ${r.nota ? `${r.nota.punts}/${r.nota.max} (${apte ? 'apte' : 'no apte'})` : 'sense nota'} · ${r.motor} · ${(r.ms / 1000).toFixed(0)} s · ${r.errors.length} errors segurs · avisos: ${r.avisos.map((a) => `${a.tipus}${a.dada ? ` ${a.dada}` : ''}`).join(', ') || 'cap'}`);
  if (r.criteris) for (const [k, v] of Object.entries(r.criteris)) console.log(`   ${k} ${v.nota}: ${v.comentari}`);
  for (const p of r.prioritaris) console.log(`   · «${p.fragment}» → «${p.forma}» [${p.regla ?? '-'}] ${p.explicacio}`);
  for (const p of r.possibles) console.log(`   ? «${p.fragment}» ${p.dubte}`);
  console.log(`   ${r.resum}\n   ↳ ${r.reescriptura ?? ''}`);
})).then(() => {
console.log(`\n${casos.length - mal}/${casos.length} com s'esperava`);
process.exit(mal ? 1 : 0);
});
