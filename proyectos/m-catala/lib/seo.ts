import type { Idioma } from './tipos';
import { marca, urlBase } from './datos';

/** Títol i descripció per als cercadors, una parella per pàgina pública. L'H1 pot ser més curt: aquí es diu què hi trobarà qui ho busca. */
type Fitxa = { titol: string; text: string };
export const SEO: Record<'comencar' | 'practica' | 'escriure' | 'simulacre' | 'oral' | 'preus' | 'convocatories' | 'guia' | 'validesa' | 'contacte', Record<Idioma, Fitxa>> = {
  comencar: {
    ca: { titol: 'Test de nivell de català gratis: B1, B2 i C1', text: 'Fes el diagnòstic en 12 minuts, sense registre ni targeta: probabilitat d\'aprovar avui, nota prevista per àrea i els tres punts que has de treballar abans de l\'examen.' },
    es: { titol: 'Test de nivel de catalán gratis: B1, B2 y C1', text: 'Haz el diagnóstico en 12 minutos, sin registro ni tarjeta: probabilidad de aprobar hoy, nota prevista por área y los tres puntos que debes trabajar antes del examen.' },
  },
  practica: {
    ca: { titol: 'Exercicis de català B1, B2 i C1 amb correcció', text: 'Pronoms febles, preposicions, accents, castellanismes, dictats i lèxic. Cada resposta es corregeix a l\'instant i cita la regla que has fallat.' },
    es: { titol: 'Ejercicios de catalán B1, B2 y C1 con corrección', text: 'Pronombres débiles, preposiciones, acentos, castellanismos, dictados y léxico. Cada respuesta se corrige al instante y cita la regla que has fallado.' },
  },
  escriure: {
    ca: { titol: 'Redaccions de català B1, B2 i C1 amb correcció', text: 'Enunciats amb el format de l\'examen: missatges, cartes, síntesis i articles d\'opinió. Escriu amb cronòmetre i rep la nota per criteris i cada error explicat.' },
    es: { titol: 'Redacciones de catalán B1, B2 y C1 con corrección', text: 'Enunciados con el formato del examen: mensajes, cartas, síntesis y artículos de opinión. Escribe con cronómetro y recibe la nota y cada error explicado.' },
  },
  simulacre: {
    ca: { titol: 'Simulacre d\'examen de català B1, B2 i C1', text: 'La part escrita sencera amb les àrees, els temps i els mínims de la prova oficial de la DPL. En acabar saps si seria apte i què t\'ha fet perdre punts.' },
    es: { titol: 'Simulacro de examen de catalán B1, B2 y C1', text: 'La parte escrita entera con las áreas, los tiempos y los mínimos de la prueba oficial de la DPL. Al acabar sabes si sería apto y qué te ha hecho perder puntos.' },
  },
  oral: {
    ca: { titol: 'Prova oral de català: monòleg i diàleg per practicar', text: 'Temes de monòleg i de diàleg per a l\'oral de B1, B2 i C1, amb el temps de preparació de la prova. Parles, i reps la correcció del que has dit a l\'instant.' },
    es: { titol: 'Prueba oral de catalán: monólogo y diálogo para practicar', text: 'Temas de monólogo y de diálogo para el oral de B1, B2 y C1, con el tiempo de preparación de la prueba. Hablas, y recibes la corrección de lo que has dicho al instante.' },
  },
  preus: {
    ca: { titol: 'Preus: 9,99 € al mes o passi fins a la prova', text: 'Diagnòstic gratis i 7 dies de tot sense targeta. Després, 9,99 € al mes, 59,99 € l\'any o un passi únic de 24,99 € per a tres mesos. Cancel·les amb un clic.' },
    es: { titol: 'Precios: 9,99 € al mes o pase hasta la prueba', text: 'Diagnóstico gratis y 7 días de todo sin tarjeta. Después, 9,99 € al mes, 59,99 € al año o un pase único de 24,99 € para tres meses. Cancelas con un clic.' },
  },
  convocatories: {
    ca: { titol: 'Convocatòries de català 2027: dates i inscripció', text: 'Dates d\'examen, terminis d\'inscripció i taxes de les proves de català de 2027: Política Lingüística (DPL), universitats (CIFALC) i escoles oficials d\'idiomes.' },
    es: { titol: 'Convocatorias de catalán 2027: fechas e inscripción', text: 'Fechas de examen, plazos de inscripción y tasas de las pruebas de catalán de 2027: Política Lingüística (DPL), universidades (CIFALC) y escuelas oficiales de idiomas.' },
  },
  guia: {
    ca: { titol: 'Guies dels exàmens oficials de català', text: 'Com és cada examen de B1, B2, C1 i C2, quin nivell demanen les oposicions i l\'ICS, quan et pots inscriure i els errors que més punts fan perdre.' },
    es: { titol: 'Guías de los exámenes oficiales de catalán', text: 'Cómo es cada examen de B1, B2, C1 y C2, qué nivel piden las oposiciones y el ICS, cuándo te puedes inscribir y los errores que más puntos hacen perder.' },
  },
  validesa: {
    ca: { titol: 'Com comprovem la correcció: prova de validesa', text: 'Comparem la nota d\'Aprova amb la d\'un professor en 20 redaccions reals de C1. Així és la prova i això és el que exigim abans de llançar la correcció.' },
    es: { titol: 'Cómo comprobamos la corrección: prueba de validez', text: 'Comparamos la nota de Aprova con la de un profesor en 20 redacciones reales de C1. Así es la prueba y esto es lo que exigimos antes de lanzar la corrección.' },
  },
  contacte: {
    ca: { titol: 'Contacte', text: 'Escriu a l\'equip d\'Aprova: dubtes sobre el teu compte, el pagament, un exercici que et sembla equivocat o llicències per a centres. Et responem per correu.' },
    es: { titol: 'Contacto', text: 'Escribe al equipo de Aprova: dudas sobre tu cuenta, el pago, un ejercicio que te parece equivocado o licencias para centros. Te respondemos por correo.' },
  },
};

/** JSON-LD dins d'un <script>: s'escapa «<» perquè cap text no pugui tancar l'etiqueta. */
export const jsonLd = (dades: unknown) => ({ __html: JSON.stringify(dades).replace(/</g, '\\u003c') });

/** Ruta de molles: [nom, camí sense idioma]. L'última és la pàgina actual. */
export const molles = (idioma: Idioma, passos: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [[marca.nombre, ''] as [string, string], ...passos].map(([name, cami], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${urlBase()}/${idioma}${cami}` })),
});
