import type { Idioma, Nivell, Tasca } from '../tipos';

/** Text breu del diagnòstic (uns 4 minuts), curt a tots els nivells: les tasques de l'examen (120–260 paraules amb documents) no hi caben. Amb id propi perquè el servidor sàpiga quin era l'encàrrec i pugui dir si el text
 *  hi respon. */
type TascaDiag = Tasca & { consigna: Record<Idioma, string> };
const fes = (id: string, nivell: Nivell, tipus: Tasca['tipus'], min: number, max: number, ca: string, es: string): TascaDiag =>
  ({ id, nivell, tipus, titol: '', enunciat: ca, consigna: { ca, es }, paraulesMin: min, paraulesMax: max, minuts: 4, registre: nivell === 'B1' ? 'proper' : 'formal', guia: { ca: "És un text breu de diagnòstic: no hi esperis el desenvolupament d'una redacció d'examen, però puntua la llengua i la resposta a l'encàrrec amb l'exigència del nivell." } });

export const TASQUES_DIAGNOSTIC: Record<string, TascaDiag> = {
  'diag-b1': fes('diag-b1', 'B1', 'nota', 50, 80,
    "Escriu un missatge de 50 a 80 paraules a una companya de feina: demà no podràs anar a treballar. Explica-li per què, demana-li que faci una cosa per tu i digues-li quan tornaràs.",
    'Escribe un mensaje de 50 a 80 palabras a una compañera de trabajo: mañana no podrás ir a trabajar. Explícale por qué, pídele que haga una cosa por ti y dile cuándo volverás.'),
  'diag-b2': fes('diag-b2', 'B2', 'nota', 70, 100,
    "Escriu una nota informativa de 70 a 100 paraules per als veïns de la teva escala: hi haurà obres a l'ascensor la setmana vinent. Digues quins dies, què cal fer amb les escombraries i a qui s'ha de trucar si hi ha cap problema.",
    'Escribe una nota informativa de 70 a 100 palabras para los vecinos de tu escalera: habrá obras en el ascensor la semana que viene. Di qué días, qué hay que hacer con la basura y a quién hay que llamar si hay algún problema.'),
  'diag-c1': fes('diag-c1', 'C1', 'argumentatiu', 80, 110,
    "Escriu un paràgraf d'opinió de 80 a 110 paraules, en registre formal, sobre aquesta afirmació: «Les administracions haurien d'oferir tots els tràmits en línia i tancar l'atenció presencial». Pren posició i dona dos arguments.",
    "Escribe un párrafo de opinión de 80 a 110 palabras, en registro formal, sobre esta afirmación: «Les administracions haurien d'oferir tots els tràmits en línia i tancar l'atenció presencial». Toma posición y da dos argumentos."),
};
