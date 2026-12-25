#!/usr/bin/env node
// Comprueba la forma de todo el contenido (motor/ESQUEMA.md). Sale con 1 si hay errores. Uso: node motor/comprobar.mjs [--resumen]
import path from 'node:path';
import { cargarTodo, NIVELLS, AREES, TIPUS, IDIOMES_EXPL, punts, leerJson, RAIZ } from './comun.mjs';
import { BLOCS, totalUs } from './muntar.mjs';

const errores = [];
const avisos = [];
const err = (d, m) => errores.push(`${d}: ${m}`);
const aviso = (d, m) => avisos.push(`${d}: ${m}`);
const esTexto = (s, min = 1) => typeof s === 'string' && s.trim().length >= min;
const { regles, items, textos, tasques, simulacres, oral, seo } = cargarTodo();
const examens = leerJson(path.join(RAIZ, 'config', 'examens.json')).nivells;
const puntIds = new Set(punts().map((p) => p.id));

// Reglas
for (const r of Object.values(regles)) {
  const d = `regla ${r.id}`;
  if (!/^[a-z0-9-]+$/.test(r.id)) err(d, 'id con caracteres no permitidos');
  if (!puntIds.has(r.punt)) err(d, `punt desconocido: ${r.punt}`);
  if (!Array.isArray(r.nivells) || !r.nivells.every((n) => NIVELLS.includes(n))) err(d, 'nivells inválido');
  if (!esTexto(r.titol?.ca, 3)) err(d, 'falta titol.ca');
  for (const l of IDIOMES_EXPL) if (!esTexto(r.regla?.[l], 20)) err(d, `falta regla.${l} (mínimo 20 caracteres)`);
  if (!Array.isArray(r.exemples) || r.exemples.length < 2 || !r.exemples.every((e) => esTexto(e.be))) err(d, 'mínimo 2 exemples con "be"');
  if (!esTexto(r.font?.nom) || !/^https?:\/\//.test(r.font?.url ?? '')) err(d, 'font.nom y font.url obligatorios');
}

// Ítems
const ids = new Set();
const norm = (s) => s.normalize('NFC').trim();
for (const it of items) {
  const d = `${it._f} · ${it.id}`;
  if (!it.id || ids.has(it.id)) err(d, 'id repetido o ausente'); ids.add(it.id);
  if (!NIVELLS.includes(it.nivell)) err(d, `nivell inválido: ${it.nivell}`);
  if (!new RegExp(`^${String(it.nivell).toLowerCase()}-${it.tipus}-\\d{4}$`).test(it.id ?? '')) err(d, `id no sigue <nivell>-<tipus>-NNNN`);
  if (!AREES.includes(it.area)) err(d, `area inválida: ${it.area}`);
  if (!TIPUS.includes(it.tipus)) err(d, `tipus inválido: ${it.tipus}`);
  if (!puntIds.has(it.punt)) err(d, `punt desconocido: ${it.punt}`);
  if (!regles[it.regla]) err(d, `regla desconocida: ${it.regla}`);
  else if (!regles[it.regla].nivells.includes(it.nivell)) aviso(d, `la regla ${it.regla} no declara el nivel ${it.nivell}`);
  if (typeof it.dificultat !== 'number' || it.dificultat < -2 || it.dificultat > 2) err(d, 'dificultat debe ser número entre -2 y 2');
  if (!['sessio', 'ia', 'huma'].includes(it.revisio)) err(d, 'revisio inválida');
  if (typeof it.gratis !== 'boolean' || typeof it.diagnostic !== 'boolean') err(d, 'gratis y diagnostic deben ser booleanos');
  const conOpc = Array.isArray(it.opcions);
  if (it.exercici !== undefined) {
    if (it.nivell !== 'C1' || ![1, 2, 3, 4].includes(it.exercici)) err(d, 'exercici: 1–4 y solo en C1');
    else if (it.exercici === 1 ? it.tipus !== 'buits' || conOpc : it.exercici === 2 ? it.tipus !== 'buits' || !conOpc : it.tipus !== 'lexic' || !conOpc) err(d, `exercici ${it.exercici}: tipus u opcions incoherentes (1 buits abierto, 2 buits con opciones, 3 y 4 lexic con opciones)`);
    if (it.exercici === 4 && conOpc && !it.opcions.every((o) => String(o).includes('___'))) aviso(d, 'exercici 4: cada opción debería ser un contexto con ___');
  }
  if (conOpc) {
    if (it.opcions.length < 3 || it.opcions.length > 4) err(d, 'opcions: 3 o 4');
    // Opciones repetidas (sin distinguir mayúsculas), salvo en el punto «puntuacio», donde las mayúsculas son precisamente lo que se evalúa.
    const distintasExactas = new Set(it.opcions.map((o) => norm(String(o)))).size === it.opcions.length;
    if (new Set(it.opcions.map((o) => norm(String(o)).toLowerCase())).size !== it.opcions.length && !(it.punt === 'puntuacio' && distintasExactas)) err(d, 'opcions repetidas');
    if (!Number.isInteger(it.resposta) || it.resposta < 0 || it.resposta >= it.opcions.length) err(d, 'resposta debe ser el índice de la opción correcta');
  }
  switch (it.tipus) {
    case 'buits':
      if (!esTexto(it.enunciat, 8) || !it.enunciat.includes('___')) err(d, 'buits: enunciat con ___');
      if (!conOpc && !(esTexto(it.resposta) || (Array.isArray(it.resposta) && it.resposta.length && it.resposta.every((x) => esTexto(x))))) err(d, 'buits: resposta string o array');
      break;
    case 'transformacio':
      if (!esTexto(it.enunciat, 10)) err(d, 'transformacio: enunciat');
      if (!Array.isArray(it.resposta) || !it.resposta.length || !it.resposta.every((x) => esTexto(x, 2))) err(d, 'transformacio: resposta array de formas aceptadas');
      break;
    case 'castellanismes':
      if (!esTexto(it.enunciat, 8)) err(d, 'castellanismes: enunciat');
      if (!conOpc) err(d, 'castellanismes: opcions obligatorias');
      if (!esTexto(it.error)) err(d, 'castellanismes: campo error (fragmento incorrecto)');
      else if (!it.enunciat?.toLowerCase().includes(it.error.toLowerCase())) err(d, 'castellanismes: el fragmento "error" no aparece en el enunciat');
      break;
    case 'lexic':
      if (!esTexto(it.enunciat, 6) || !conOpc) err(d, 'lexic: enunciat y opcions');
      break;
    case 'dictat': {
      if (!esTexto(it.text, 20)) err(d, 'dictat: text');
      const n = (it.text ?? '').split(/\s+/).length;
      if (n < 10 || n > 45) err(d, `dictat: ${n} palabras (10–45)`);
      if (it.resposta !== it.text) err(d, 'dictat: resposta debe ser igual a text');
      break;
    }
    case 'lectura':
    case 'co': {
      const t = textos[it.textId];
      if (!t) err(d, `textId desconocido: ${it.textId}`);
      else if (t.area !== it.tipus) err(d, `el texto ${it.textId} es de area ${t.area}`);
      if (!esTexto(it.enunciat, 6) || !conOpc) err(d, 'lectura/co: enunciat y opcions');
      break;
    }
  }
  if (it.area === 'us' && !['buits', 'transformacio', 'castellanismes', 'lexic', 'dictat'].includes(it.tipus)) err(d, 'area us con tipus incoherente');
  if (['lectura', 'co'].includes(it.tipus) && it.area !== it.tipus) err(d, 'area debe coincidir con tipus en lectura/co');
}

// Textos
for (const t of Object.values(textos)) {
  const d = `${t._f} · ${t.id}`;
  if (!NIVELLS.includes(t.nivell)) err(d, 'nivell');
  if (!['lectura', 'co'].includes(t.area)) err(d, 'area lectura|co');
  if (!esTexto(t.titol, 3) || !esTexto(t.text, 200)) err(d, 'titol y text (mínimo 200 caracteres)');
  const n = (t.text ?? '').split(/\s+/).length;
  const lim = t.area === 'co' ? [60, 260] : { B1: [120, 280], B2: [220, 450], C1: [350, 700], C2: [450, 900] }[t.nivell] ?? [100, 900];
  if (n < lim[0] || n > lim[1]) aviso(d, `${n} palabras (esperado ${lim[0]}–${lim[1]})`);
  if (!Array.isArray(t.preguntes) || t.preguntes.length < 3) err(d, 'mínimo 3 preguntes');
  else for (const p of t.preguntes) {
    if (!esTexto(p.id) || !esTexto(p.enunciat, 6) || !Array.isArray(p.opcions) || p.opcions.length < 3 || p.opcions.length > 4) err(d, `pregunta ${p.id}: enunciat y 3–4 opcions`);
    if (!Number.isInteger(p.resposta) || p.resposta < 0 || p.resposta >= (p.opcions?.length ?? 0)) err(d, `pregunta ${p.id}: resposta índice`);
  }
  if (!['sessio', 'ia', 'huma'].includes(t.revisio)) err(d, 'revisio');
}

// Tareas. Extensión [mín, máx, minutos] según el examen de la DPL (B2: ±10 palabras sobre la cifra orientativa oficial).
const TIPUS_TASCA = ['sintesi', 'argumentatiu-3-fonts', 'missatge', 'carta-personal', 'carta-formal', 'argumentatiu', 'text-descriptiu', 'correu', 'text-informatiu', 'nota'];
const FONTS_TASCA = { sintesi: { n: 3, min: 200 }, 'argumentatiu-3-fonts': { n: 3, min: 200 }, missatge: { n: 4, min: 40 } };
const EXTENSIO = { 'C1 sintesi': [180, 200, 60], 'C1 argumentatiu-3-fonts': [240, 260, 75], 'B1 missatge': [120, 130, 40], 'B2 carta-personal': [140, 160, 40], 'B2 argumentatiu': [170, 190, 50], 'B2 text-descriptiu': [170, 190, 50], 'B2 carta-formal': [170, 190, 50] };
for (const t of Object.values(tasques)) {
  const d = `${t._f} · ${t.id}`;
  if (!NIVELLS.includes(t.nivell)) err(d, 'nivell');
  if (!TIPUS_TASCA.includes(t.tipus)) err(d, `tipus ${t.tipus}`);
  if (!esTexto(t.enunciat, 30)) err(d, 'enunciat');
  const fonts = FONTS_TASCA[t.tipus];
  if (fonts && (!Array.isArray(t.fonts) || t.fonts.length !== fonts.n || !t.fonts.every((f) => esTexto(f.titol) && esTexto(f.text, fonts.min)))) err(d, `${fonts.n} fonts con titol y text (mínimo ${fonts.min} caracteres)`);
  const of = EXTENSIO[`${t.nivell} ${t.tipus}`];
  if (of && (t.paraulesMin !== of[0] || t.paraulesMax !== of[1])) aviso(d, `${t.paraulesMin}–${t.paraulesMax} palabras; el examen pide ${of[0]}–${of[1]}`);
  if (of && t.minuts !== of[2]) aviso(d, `${t.minuts} minutos; se esperan ${of[2]}`);
  if (!(t.paraulesMin > 0 && t.paraulesMax > t.paraulesMin && t.minuts > 0)) err(d, 'paraulesMin, paraulesMax, minuts');
  if (!esTexto(t.guia?.ca, 20)) err(d, 'guia.ca');
}

// Simulacros
for (const s of simulacres) {
  const d = `${s._f} · ${s.id}`;
  if (!NIVELLS.includes(s.nivell)) err(d, 'nivell');
  const a = s.arees ?? {};
  if (!a.us?.items?.length) err(d, 'arees.us.items');
  else for (const id of a.us.items) if (!ids.has(id)) err(d, `item desconocido ${id}`);
  const esperados = BLOCS[s.nivell] ? totalUs(s.nivell) : 0;
  if (esperados && a.us?.items && a.us.items.length !== esperados) aviso(d, `us tiene ${a.us.items.length} ítems; el examen tiene ${esperados}`);
  if (!a.escrit?.tasca && !a.escrit?.tasques) err(d, 'arees.escrit.tasca');
  for (const tid of [a.escrit?.tasca, ...(a.escrit?.tasques ?? [])].filter(Boolean)) if (!tasques[tid]) err(d, `tasca desconocida ${tid}`);
  {
    for (const k of ['co', 'lectura'].filter((id) => examens[s.nivell]?.arees.some((x) => x.id === id))) {
      if (!a[k]?.textos?.length) err(d, `arees.${k}.textos`);
      else for (const tid of a[k].textos) { if (!textos[tid]) err(d, `text desconocido ${tid}`); else if (textos[tid].area !== k) err(d, `${tid} no es de area ${k}`); }
    }
  }
}

// Oral
if (oral.sons) for (const s of oral.sons.sons ?? []) { if (!esTexto(s.id) || !esTexto(s.nom?.ca) || !Array.isArray(s.paraules) || s.paraules.length < 3) err(`so ${s.id}`, 'id, nom.ca y mínimo 3 paraules'); }
if (oral.lectures) {
  const sonIds = new Set((oral.sons?.sons ?? []).map((s) => s.id));
  for (const l of oral.lectures.lectures ?? []) {
    const d = `lectura oral ${l.id}`;
    if (!esTexto(l.text, 80)) err(d, 'text');
    if (!Array.isArray(l.sons) || !l.sons.every((s) => sonIds.has(s))) err(d, 'sons desconocidos');
    for (const [w, ss] of Object.entries(l.paraulesClau ?? {})) { if (!l.text.toLowerCase().includes(w.toLowerCase())) err(d, `paraula clau "${w}" no está en el text`); if (!ss.every((s) => sonIds.has(s))) err(d, `sons de "${w}" desconocidos`); }
  }
}

// Pruebas orales (config/oral-proves.json)
const idsOral = new Set();
for (const p of leerJson(path.join(RAIZ, 'config', 'oral-proves.json')).proves) {
  const d = `prueba oral ${p.id}`;
  if (!p.id || idsOral.has(p.id)) err(d, 'id repetido o ausente'); idsOral.add(p.id);
  if (!NIVELLS.includes(p.nivell)) err(d, 'nivell');
  if (!['monoleg', 'dialeg'].includes(p.tipus)) err(d, `tipus ${p.tipus}`);
  if (!esTexto(p.titol, 3) || !esTexto(p.consigna, 30) || !(p.segons > 0)) err(d, 'titol, consigna y segons');
  if (p.tipus === 'dialeg' && (!Array.isArray(p.torns) || p.torns.length < 2 || !p.torns.every((x) => esTexto(x)))) err(d, 'torns: mínimo 2');
  if (p.tipus === 'monoleg' && !(p.preparacio > 0)) err(d, 'preparacio');
  if (p.font !== undefined) {
    if (!['audio', 'lectura'].includes(p.font?.tipus) || !esTexto(p.font.titol, 3) || !esTexto(p.font.text, 200)) err(d, 'font: { tipus: audio | lectura, titol, text }');
    else {
      const n = p.font.text.split(/\s+/).length, lim = p.font.tipus === 'audio' ? [350, 500] : [150, 220];
      if (n < lim[0] || n > lim[1]) aviso(d, `font de ${n} palabras (esperado ${lim[0]}–${lim[1]})`);
    }
  } else if (p.tipus === 'monoleg' && ['B1', 'C1'].includes(p.nivell)) aviso(d, `sin font: el monólogo del ${p.nivell} parte de ${p.nivell === 'C1' ? 'un audio' : 'una lectura'}`);
}

// SEO
const slugs = new Set();
for (const p of seo) {
  const d = `${p._f}`;
  if (!/^[a-z0-9-]+$/.test(p.slug ?? '') || slugs.has(p.slug)) err(d, 'slug inválido o repetido'); slugs.add(p.slug);
  for (const l of ['ca', 'es']) { if (!esTexto(p.titol?.[l], 10) || !esTexto(p.descripcio?.[l], 40) || !Array.isArray(p.seccions?.[l]) || p.seccions[l].length < 3) err(d, `${l}: titol, descripcio y mínimo 3 seccions`); }
  if (p.test !== undefined) {
    if (!Array.isArray(p.test) || p.test.length < 5) err(d, 'test: mínimo 5 preguntas');
    else p.test.forEach((q, i) => {
      if (typeof q.frase !== 'string' || q.frase.split('___').length !== 2) err(d, `test ${i + 1}: la frase necesita un solo «___»`);
      if (!Array.isArray(q.opcions) || q.opcions.length < 2 || new Set(q.opcions).size !== q.opcions.length || !(Number.isInteger(q.bona) && q.bona >= 0 && q.bona < q.opcions.length)) err(d, `test ${i + 1}: opcions repetidas o índice bona fuera de rango`);
      for (const l of ['ca', 'es']) if (!esTexto(q.perque?.[l], 10)) err(d, `test ${i + 1}: falta perque.${l}`);
    });
  } else if (/test d'aquesta pàgina|exercicis d'aquesta pàgina|test de esta página|ejercicios de esta página/i.test(JSON.stringify(p.seccions))) err(d, 'el texto habla del test de la página pero no hay test');
  for (const l of ['ca', 'es']) for (const m of JSON.stringify([p.seccions?.[l], p.faq?.[l]] ?? '').matchAll(/\/(ca|es)\/guia\/([a-z0-9-]+)/g)) { if (m[1] !== l) err(d, `${l}: enlace a la otra lengua (${m[0]})`); if (!seo.some((x) => x.slug === m[2])) err(d, `${l}: enlace a una guía que no existe (${m[2]})`); }
}

// Resumen
const porNivelTipo = {};
for (const it of items) { const k = `${it.nivell} ${it.tipus}`; porNivelTipo[k] = (porNivelTipo[k] ?? 0) + 1; }
console.log(`Reglas: ${Object.keys(regles).length} · Ítems: ${items.length} · Textos: ${Object.keys(textos).length} · Tareas: ${Object.keys(tasques).length} · Simulacros: ${simulacres.length} · SEO: ${seo.length}`);
if (process.argv.includes('--resumen')) for (const [k, v] of Object.entries(porNivelTipo).sort()) console.log(`  ${k}: ${v}`);
for (const a of avisos.slice(0, 40)) console.log('aviso ·', a);
if (avisos.length > 40) console.log(`… y ${avisos.length - 40} avisos más`);
for (const e of errores) console.error('ERROR ·', e);
if (errores.length) { console.error(`${errores.length} errores`); process.exit(1); }
console.log('Contenido correcto.');
