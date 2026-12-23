#!/usr/bin/env node
// Compila contenido/ → generado/banc.json (lo único que lee la app). Monta además los simulacros de B1, B2 y C1 con la
// estructura oficial (config/examens.json) a partir del banco, de forma determinista (motor/muntar.mjs), salvo que exista un
// simulacro escrito a mano en contenido/simulacres/, y baraja las opciones de los ítems.
import fs from 'node:fs';
import path from 'node:path';
import { cargarTodo, RAIZ, leerJson } from './comun.mjs';
import { barrejarOpcions, muntarSimulacres } from './muntar.mjs';

const { regles, items, textos, tasques, simulacres, oral, seo } = cargarTodo();
const examens = leerJson(path.join(RAIZ, 'config', 'examens.json')).nivells;
const limpiar = (o) => { const { _f, ...r } = o; return r; };

const simulacresFinal = simulacres.map(limpiar);
for (const nivell of ['B1', 'B2', 'C1']) {
  if (!examens[nivell]?.actiu) continue;
  simulacresFinal.push(...muntarSimulacres(nivell, { examen: examens[nivell], items, textos: Object.values(textos), tasques: Object.values(tasques), fets: simulacresFinal.slice() }));
}

const resum = {
  total: items.length,
  perNivell: Object.fromEntries(['B1', 'B2', 'C1', 'C2'].map((n) => [n, items.filter((i) => i.nivell === n).length])),
  perTipus: items.reduce((a, i) => ((a[i.tipus] = (a[i.tipus] ?? 0) + 1), a), {}),
  gratis: items.filter((i) => i.gratis).length,
  diagnostic: items.filter((i) => i.diagnostic).length,
  revisioHumana: items.filter((i) => i.revisio === 'huma').length,
  textos: Object.keys(textos).length,
  tasques: Object.keys(tasques).length,
  simulacres: simulacresFinal.length,
};

const banc = {
  actualitzat: new Date().toISOString().slice(0, 10),
  regles,
  items: items.map((i) => barrejarOpcions(limpiar(i))),
  textos: Object.fromEntries(Object.values(textos).map((t) => [t.id, { ...limpiar(t), preguntes: t.preguntes.map((p) => barrejarOpcions(p, `${t.id}-${p.id}`)) }])),
  tasques: Object.fromEntries(Object.values(tasques).map((t) => [t.id, limpiar(t)])),
  simulacres: simulacresFinal,
  oral: { l1: oral.sons?.l1 ?? 'es', sons: oral.sons?.sons ?? [], lectures: oral.lectures?.lectures ?? [] },
  seo: seo.map(limpiar),
  resum,
};
fs.mkdirSync(path.join(RAIZ, 'generado'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'generado', 'banc.json'), JSON.stringify(banc));
console.log(`banc.json: ${resum.total} ítems (gratis ${resum.gratis}, diagnòstic ${resum.diagnostic}), ${resum.textos} textos, ${resum.tasques} tasques, ${resum.simulacres} simulacres (${simulacresFinal.filter((s) => s.complet === false).length} incomplets), ${seo.length} pàgines SEO, ${Object.keys(regles).length} regles`);
