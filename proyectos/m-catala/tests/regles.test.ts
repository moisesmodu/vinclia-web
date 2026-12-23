// Falsos positius i falsos negatius de les regles pròpies: són l'única correcció segura quan LanguageTool no respon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { detectar, potSerNomPropi } from '../lib/correccio/regles';

const CORRECTES = [
  'Hi han fet moltes millores, al barri.', 'A la plaça hi han pres cafè els jubilats.', "D'aquesta casa, n'hi han tret tots els mobles.", 'La por que té que el trobin no el deixa dormir.',
  'De tant soroll que hi ha que no se sent res.', 'He hagut de treure el pa del forn i agafar-lo que encara cremava.', 'El pis és a nivell de carrer.', 'La botiga és a nivell del mar.',
  'Atès que no hi ha places, ho deixarem per a la setmana vinent.', 'Donat que plou, ens quedem a casa.', 'La universitat i la unió de veïns han signat la idea.', "L'illa és petita i l'última barca surt a les vuit.",
  'La història de la immigració a la indústria tèxtil.', 'Menja iogurt de iogurtera i escolta heavy al hall.', 'El iaio juga amb el iode de la farmaciola.', 'La una és bona hora per dinar.',
  'Vull parlar amb ell de tu.', 'El hobby de la meva germana és la fotografia.', "Vaig deixar-lo de seguida perquè era d'algú altre.", 'El fet que no hagi vingut em preocupa.',
  'Abans que arribin, para taula.', "Des que visc a Lleida, faig més esport.", 'Aquest mes important hem tancat els comptes.', "El mes més fred de l'any és el gener.",
  "El conserge ens dona compte de les incidències.", 'La Núria té a veure amb la decisió.', "No sé què fer ni què dir-te.", 'Es va fer tard i es va posar a ploure.',
  "Els alumnes es fan amb tothom.", "L'escola d'adults és a prop de l'hospital.", 'Cal que ho comptis bé abans de pagar.', 'Té set, i que en tingui és normal.',
  'La asimetria del rostre es nota poc.', 'Anem a El Vendrell i a L\'Escala.', 'He escrit a la Haia i a la host de sempre.', 'Per això mateix, doncs, ho deixem estar.',
  'El preu oscil·la entre deu i vint euros, a mesura que pugen.', 'Estic segura que cancel·la amb un clic.',
  "M'he adonat que faltava una signatura.", 'Com més estudio, més en sé.', 'Hem de parlar del que ens preocupa.', "Són les dotze i encara no han obert.", 'Un litre de uisqui no és cap medicina.',
];
const INCORRECTES: [string, string][] = [
  ['Tindrem que esperar una hora.', 'haurem de'], ['Potser tinguin que marxar.', 'hagin de'], ['He tingut que trucar dues vegades.', 'hagut de'], ['Els documents que tinc que portar.', 'he de'],
  ['Teníem que dir-ho abans.', 'havíem de'], ['Hi havia que fer cua.', 'calia'], ['Hi haurà que demanar hora.', 'caldrà'], ['Això no té res que veure amb mi.', 'té res a veure'],
  ['Per lo que dius, estàs content.', 'pel que'], ['Lo més important és arribar-hi.', 'el'], ['Lo únic que vull és dormir.', 'el'], ['Vull parlar-te d’algo.', "d'alguna cosa"],
  ['L’universitat obre dilluns.', 'la universitat'], ["L'idea és bona.", 'la idea'], ["L'història comença aquí.", 'la història'], ["L'informació no és correcta.", 'la informació'],
  ['El home va arribar tard.', "l'home"], ['Vaig a la escola cada dia.', "l'escola"], ['Un got de aigua, si us plau.', "d'aigua"], ['És la opinió de un expert.', "d'un"],
  ['No és la hora de dinar.', "l'hora"], ['El informe és a la taula.', "l'informe"], ["M'he donat compte de l'error.", "me n'he adonat"], ['Es va donar compte massa tard.', "se'n va adonar"],
  ['El fet de que no vingui em sap greu.', 'el fet que'], ['Abans de que arribin, para taula.', 'abans que'], ['Des de que visc aquí, camino més.', 'des que'], ['Espera fins a que torni.', 'fins que'],
  ['No ha vingut degut a que plovia.', 'perquè'], ['En base a la llei, no es pot.', "d'acord amb"], ['A nivell de preu, és car.', 'pel que fa a'], ['Hi han secretaris nous al centre.', 'hi ha'],
  ['Hi havien moltes persones.', 'hi havia'], ['Entonces vam marxar.', 'aleshores'], ['No obre hasta dilluns.', 'fins a'], ['Hem de cumplir el termini.', 'complir'],
  ['Per a que ho sàpigues, demà no obrim.', 'perquè'], ['Quant més estudio, més en sé.', 'com més'], ['En quant a la beca, no en sé res.', 'quant a'], ['Vindrem de el poble a peu.', 'del'],
  ['No se com fer-ho.', 'no sé'], ['Tal i com vam dir, tanquem.', 'tal com'],
];

test('43 frases correctes: cap error segur', () => {
  const mal = CORRECTES.map((f) => [f, detectar(f).filter((e) => e.segur).map((e) => `${e.fragment}→${e.forma}`)] as const).filter(([, e]) => e.length);
  assert.deepEqual(mal, []);
});

test('43 frases incorrectes: es detecta l\'error i la forma proposada és la bona', () => {
  const mal = INCORRECTES.filter(([f, forma]) => !detectar(f).some((e) => e.segur && e.forma === forma)).map(([f, forma]) => [f, forma, detectar(f).map((e) => `${e.fragment}→${e.forma}${e.segur ? '' : '?'}`)]);
  assert.deepEqual(mal, []);
});

test('«doncs» causal surt com a possible error, no com a segur', () => {
  const e = detectar('No vinc, doncs estic malalt.');
  assert.deepEqual(e.map((x) => [x.fragment, x.segur]), [['doncs', false]]);
  assert.deepEqual(detectar('No hi ha ningú. Per tant, doncs, tornem demà.'), []);
});

test('apòstrof tipogràfic i text descompost (NFD): mateix error, amb el fragment i la posició de l\'original', () => {
  const nfd = 'Després, l’història: tindré que anar-hi.'.normalize('NFD');
  const e = detectar(nfd).filter((x) => x.segur);
  assert.deepEqual(e.map((x) => x.forma), ['la història', 'hauré de']);
  for (const x of e) assert.equal(nfd.slice(x.offset, x.offset + x.length), x.fragment);
});

test('els exemples correctes i les respostes bones del banc no donen cap error segur', () => {
  const mal: string[] = [];
  const mira = (id: string, t: unknown) => { if (typeof t === 'string') for (const e of detectar(t).filter((x) => x.segur)) mal.push(`${id}: ${e.fragment}→${e.forma} | ${t}`); };
  for (const f of fs.readdirSync('contenido/textos')) { const t = JSON.parse(fs.readFileSync(`contenido/textos/${f}`, 'utf8')); mira(t.id, t.text); }
  for (const f of fs.readdirSync('contenido/tasques')) { const t = JSON.parse(fs.readFileSync(`contenido/tasques/${f}`, 'utf8')); mira(t.id, t.enunciat); for (const x of t.fonts ?? []) mira(t.id, x.text); }
  for (const n of ['B1', 'B2', 'C1']) for (const i of JSON.parse(fs.readFileSync(`contenido/items/${n}/dictat.json`, 'utf8'))) mira(i.id, i.text);
  for (const n of ['B1', 'B2', 'C1']) for (const i of JSON.parse(fs.readFileSync(`contenido/items/${n}/transformacio.json`, 'utf8'))) for (const r of i.resposta) mira(i.id, r);
  assert.deepEqual(mal, []);
});

test('noms propis: amb majúscula enmig de la frase són dubtosos; a l\'inici, no', () => {
  const t = 'Visc a Bellcaire amb en Puigdollers. Necesito ajuda.';
  assert.equal(potSerNomPropi(t, t.indexOf('Bellcaire'), 9), true);
  assert.equal(potSerNomPropi(t, t.indexOf('Necesito'), 8), false);
  assert.equal(potSerNomPropi(t, 0, 4), false);
  assert.equal(potSerNomPropi(t, t.indexOf('ajuda'), 5), false);
});
