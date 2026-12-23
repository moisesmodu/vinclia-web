// Páginas legales (LSSI, RGPD, cookies) y «Quiénes somos y método», generadas con los datos del titular.
// Revisión recomendada por un gestor antes de solicitar AdSense; el texto sigue la guía de la AEPD.
import type { Lang } from './def';
import { sitio, anunciosActivos, analiticaVercel } from './sitio';
import { productosSitio, precio } from './productos';

export interface PaginaLegal { titulo: string; descripcion: string; html: string }

// Sitio de EE. UU.: mismo titular (español, por eso siguen la LSSI y el RGPD) pero otras fuentes y el aviso de que no es el IRS.
const OBJETO_US = (n: string) => `<h2>Objeto y uso</h2><p>${n} es un sitio independiente: <strong>no somos el IRS, la Administración del Seguro Social ni ninguna agencia del gobierno</strong> de Estados Unidos ni de ningún estado, y no tenemos relación con ellos. Ofrecemos calculadoras y tablas gratuitas con fines informativos, en español. Los resultados son orientativos: se calculan con las cifras publicadas por el IRS, la SSA, el Departamento de Trabajo y los departamentos de impuestos estatales citados en cada página, pero no sustituyen a un preparador de impuestos (CPA o agente inscrito), ni tu talón de pago ni tu declaración. No damos asesoría fiscal, migratoria ni legal, no tramitamos ITIN ni declaraciones y no recogemos los datos de los cálculos: todo se calcula en tu navegador.</p>`;
const METODO_US = `<h2>Cómo calculamos</h2><p>Cada calculadora aplica paso a paso las reglas que cita: el Código de Impuestos Internos (Internal Revenue Code), la Publicación 15-T del IRS para la retención, el Schedule SE para el trabajo por cuenta propia, la ley One Big Beautiful Bill de 2025, la Ley de Normas Justas de Trabajo (FLSA) y las leyes de impuestos de cada estado. El método y sus simplificaciones están publicados en cada página, debajo de la herramienta, con un ejemplo numérico.</p>
<h2>De dónde salen los datos</h2><p>Las cifras (tramos federales, deducción estándar, tope del Seguro Social, crédito por hijos, salario mínimo, tramos y deducciones de cada estado) están en archivos separados por año, cada una con su fuente oficial: IRS (Rev. Proc. 2025-32 para 2026), SSA, Departamento de Trabajo y departamentos de impuestos estatales. Las que no se han podido confirmar en la página oficial se marcan como pendientes de verificar y se revisan cada semana.</p>
<h2>Cómo se actualiza</h2><p>Cada semana se revisan las publicaciones del IRS, la SSA y los estados. Si cambia una cifra, se actualiza el archivo de parámetros, se ejecutan las pruebas automáticas de cálculo y se vuelve a publicar el sitio; la fecha de cada página indica su última revisión.</p>`;

// Analítica que de verdad carga el sitio (Base.astro): Vercel Web Analytics si se compila en Vercel, Umami propio si la construcción
// define UMAMI_SRC (el servidor) y UMAMI_ID (el sitio).
// La política de privacidad y la de cookies la describen tal cual; si no hay ninguna, lo dicen.
function analitica(lang: Lang): { nombre: string; privacidad: string } {
  const es = lang === 'es';
  const vercel = analiticaVercel(), umami = !!sitio.umami.id;
  const propia = umami && !/cloud\.umami\.is/.test(sitio.umami.src);
  const nombre = [vercel && 'Vercel Web Analytics', umami && (propia ? (es ? 'Umami en un servidor propio' : 'Umami en un servidor propi') : 'Umami')].filter(Boolean).join(es ? ' y ' : ' i ');
  if (!nombre) return { nombre: '', privacidad: '' };
  return {
    nombre,
    privacidad: es
      ? `<li><strong>Estadísticas:</strong> usamos ${nombre}, una analítica sin cookies que no guarda direcciones IP ni identifica a personas. Mide páginas vistas, país, origen de la visita y tipo de dispositivo de forma agregada.${vercel ? ' La presta Vercel Inc. como encargado del tratamiento.' : ''} Base legal: interés legítimo (art. 6.1.f RGPD) en saber qué herramientas se usan.</li>`
      : `<li><strong>Estadístiques:</strong> fem servir ${nombre}, una analítica sense galetes que no desa adreces IP ni identifica persones. Mesura pàgines vistes, país, origen de la visita i tipus de dispositiu de manera agregada.${vercel ? ' La presta Vercel Inc. com a encarregat del tractament.' : ''} Base legal: interès legítim (art. 6.1.f RGPD) a saber quines eines es fan servir.</li>`,
  };
}

export function legal(id: string, lang: Lang, actualizado: string): PaginaLegal {
  const us = sitio.pais === 'us';
  const t = sitio.titular, n = sitio.nombre, dom = sitio.dominio.replace(/^https?:\/\//, '');
  const ads = anunciosActivos();
  const es = lang === 'es';
  // Textos propios del sitio (sitio.json → «legal»): HogarClaro no habla de nóminas ni del SEPE. Sin ellos, los de siempre.
  const X: Record<string, string> = sitio.legal?.[lang] ?? {};
  const an = analitica(lang);
  const anEs = an.nombre ? `La analítica (${an.nombre}) funciona sin cookies.` : 'No usamos herramientas de analítica.';
  const anCa = an.nombre ? `L’analítica (${an.nombre}) funciona sense galetes.` : 'No fem servir eines d’analítica.';
  switch (id) {
    case 'aviso':
      return es ? {
        titulo: `Aviso legal · ${n}`, descripcion: `Datos del titular de ${n} y condiciones de uso del sitio.`,
        html: `<p>En cumplimiento del artículo 10 de la Ley 34/2002 de Servicios de la Sociedad de la Información (LSSI), se informa de que este sitio web, <strong>${dom}</strong>, es titularidad de <strong>${t.nombre}</strong>, con NIF ${t.nif} y domicilio en ${t.domicilio}. Contacto: <a href="mailto:${t.email}">${t.email}</a>.</p>
${us ? OBJETO_US(n) : `<h2>Objeto y uso</h2><p>${n} ofrece calculadoras y tablas de datos gratuitas con fines informativos. Los resultados son orientativos: se calculan con la normativa publicada en el BOE y en las fuentes oficiales citadas en cada página, pero no sustituyen ${X.sustituye ?? 'el asesoramiento de un profesional ni los cálculos de la empresa, la Seguridad Social, el SEPE o la Agencia Tributaria'}. No se prestan servicios de asesoría ni se recogen datos de los cálculos: todo se calcula en tu navegador.</p>`}
<h2>Responsabilidad</h2><p>El titular revisa los parámetros con cada cambio normativo y corrige los errores que se le comuniquen, pero no responde de las decisiones tomadas a partir de los resultados. Los enlaces a sitios de terceros se ofrecen como referencia.</p>
<h2>Propiedad intelectual</h2><p>El código, los textos y el diseño son del titular. Las tablas de datos pueden citarse libremente enlazando a la página de origen.</p>
<h2>Legislación</h2><p>Este aviso se rige por la ley española.</p>`,
      } : {
        titulo: `Avís legal · ${n}`, descripcion: `Dades del titular de ${n} i condicions d’ús del lloc.`,
        html: `<p>En compliment de l’article 10 de la Llei 34/2002 de serveis de la societat de la informació (LSSI), s’informa que aquest lloc web, <strong>${dom}</strong>, és titularitat de <strong>${t.nombre}</strong>, amb NIF ${t.nif} i domicili a ${t.domicilio}. Contacte: <a href="mailto:${t.email}">${t.email}</a>.</p>
<h2>Objecte i ús</h2><p>${n} ofereix calculadores i taules de dades gratuïtes amb finalitats informatives. Els resultats són orientatius: es calculen amb la normativa publicada al BOE i a les fonts oficials citades a cada pàgina, però no substitueixen ${X.sustituye ?? 'l’assessorament d’un professional ni els càlculs de l’empresa, la Seguretat Social, el SEPE o l’Agència Tributària'}. No es presten serveis d’assessoria ni es recullen dades dels càlculs: tot es calcula al teu navegador.</p>
<h2>Responsabilitat</h2><p>El titular revisa els paràmetres amb cada canvi normatiu i corregeix els errors que se li comuniquin, però no respon de les decisions preses a partir dels resultats. Els enllaços a llocs de tercers s’ofereixen com a referència.</p>
<h2>Propietat intel·lectual</h2><p>El codi, els textos i el disseny són del titular. Les taules de dades es poden citar lliurement enllaçant a la pàgina d’origen.</p>
<h2>Legislació</h2><p>Aquest avís es regeix per la llei espanyola.</p>`,
      };
    case 'privacidad':
      return es ? {
        titulo: `Política de privacidad · ${n}`, descripcion: `Qué datos se tratan en ${n}, con qué base legal y cómo ejercer tus derechos.`,
        html: `<p><strong>Responsable:</strong> ${t.nombre}, NIF ${t.nif}, ${t.domicilio}. Contacto: <a href="mailto:${t.email}">${t.email}</a>.</p>
<h2>Qué datos tratamos</h2><ul><li><strong>Calculadoras:</strong> los datos que escribes (salario, fechas, situación familiar) se procesan solo en tu navegador. No se envían ni se guardan en ningún servidor. Si usas «Copiar enlace», los datos van en la propia dirección que compartes.</li>
${an.privacidad}
<li><strong>Compras:</strong> si compras un producto digital, el pago lo procesa Stripe Payments Europe, Ltd. (responsable independiente de los datos de pago). Nosotros recibimos tu nombre, tu correo y el importe para entregarte el producto, atender reclamaciones y cumplir las obligaciones fiscales. Base legal: el contrato (art. 6.1.b RGPD) y la obligación legal (art. 6.1.c). Se conservan el tiempo que exige la ley tributaria.</li>
<li><strong>Correo:</strong> si nos escribes, usamos tu dirección solo para responderte y la borramos cuando ya no es necesaria. Base legal: tu consentimiento.</li>
${ads ? `<li><strong>Publicidad:</strong> el sitio muestra anuncios de Google AdSense. Google y sus socios pueden usar cookies e identificadores para mostrar anuncios y medirlos, personalizados o no según lo que elijas en el aviso de consentimiento (marco TCF 2.2 de IAB Europe). Base legal: tu consentimiento, que puedes retirar en cualquier momento desde «Gestionar cookies». Más información en <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">cómo usa Google la información de los sitios que usan sus servicios</a>.</li>` : ''}</ul>
<h2>Encargados y transferencias</h2><p>El sitio se aloja en un servidor propio alojado en un proveedor de infraestructura, que actúa como encargado del tratamiento.${ads ? ' Google Ireland Ltd. actúa como responsable independiente para la publicidad.' : ''}</p>
<h2>Tus derechos</h2><p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${t.email}. Si no te atendemos bien, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" rel="noopener">aepd.es</a>).</p>`,
      } : {
        titulo: `Política de privacitat · ${n}`, descripcion: `Quines dades es tracten a ${n}, amb quina base legal i com exercir els teus drets.`,
        html: `<p><strong>Responsable:</strong> ${t.nombre}, NIF ${t.nif}, ${t.domicilio}. Contacte: <a href="mailto:${t.email}">${t.email}</a>.</p>
<h2>Quines dades tractem</h2><ul><li><strong>Calculadores:</strong> les dades que escrius (salari, dates, situació familiar) es processen només al teu navegador. No s’envien ni es desen en cap servidor. Si fas servir «Copia l’enllaç», les dades van a la mateixa adreça que comparteixes.</li>
${an.privacidad}
<li><strong>Compres:</strong> si compres un producte digital, el pagament el processa Stripe Payments Europe, Ltd. (responsable independent de les dades de pagament). Nosaltres rebem el teu nom, el teu correu i l’import per lliurar-te el producte, atendre reclamacions i complir les obligacions fiscals. Base legal: el contracte (art. 6.1.b RGPD) i l’obligació legal (art. 6.1.c). Es conserven el temps que exigeix la llei tributària.</li>
<li><strong>Correu:</strong> si ens escrius, fem servir la teva adreça només per respondre’t i l’esborrem quan ja no cal. Base legal: el teu consentiment.</li>
${ads ? `<li><strong>Publicitat:</strong> el lloc mostra anuncis de Google AdSense. Google i els seus socis poden fer servir galetes i identificadors per mostrar anuncis i mesurar-los, personalitzats o no segons el que triïs a l’avís de consentiment (marc TCF 2.2 d’IAB Europe). Base legal: el teu consentiment, que pots retirar en qualsevol moment des de «Gestiona les galetes». Més informació a <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">com fa servir Google la informació dels llocs que utilitzen els seus serveis</a>.</li>` : ''}</ul>
<h2>Encarregats i transferències</h2><p>El lloc s’allotja en un servidor propi allotjat en un proveïdor d’infraestructura, que actua com a encarregat del tractament.${ads ? ' Google Ireland Ltd. actua com a responsable independent per a la publicitat.' : ''}</p>
<h2>Els teus drets</h2><p>Pots demanar accés, rectificació, supressió, oposició, limitació i portabilitat escrivint a ${t.email}. Si no t’atenem bé, pots reclamar davant l’Agència Espanyola de Protecció de Dades (<a href="https://www.aepd.es" rel="noopener">aepd.es</a>).</p>`,
      };
    case 'cookies':
      return es ? {
        titulo: `Política de cookies · ${n}`, descripcion: `Qué cookies usa ${n} y cómo gestionarlas.`,
        html: ads
          ? `<p>Este sitio no instala cookies propias. ${anEs}</p><p>Los anuncios de <strong>Google AdSense</strong> sí pueden usar cookies e identificadores de Google y de sus socios publicitarios. Antes de usarlos te pedimos permiso con el aviso de consentimiento de Google, certificado para el marco TCF 2.2 de IAB Europe. Puedes aceptar, rechazar o elegir por finalidades, y cambiar tu decisión cuando quieras con el enlace «Gestionar cookies» del pie de página.</p><p>Si rechazas, verás anuncios no personalizados, que solo usan cookies para limitar la frecuencia y detectar fraude. También puedes borrar o bloquear las cookies desde tu navegador. Lista de socios y finalidades: <a href="https://policies.google.com/technologies/cookies" rel="noopener">política de cookies de Google</a>.</p>`
          : `<p>Este sitio <strong>no usa cookies</strong>: ni propias ni de terceros. ${anEs} No guardamos datos personales, por eso no te mostramos ningún aviso.</p><p>Si en el futuro se incorporan anuncios, se te pedirá consentimiento con el aviso certificado de Google (marco TCF 2.2) antes de instalar ninguna cookie, y esta página se actualizará.</p>`,
      } : {
        titulo: `Política de galetes · ${n}`, descripcion: `Quines galetes fa servir ${n} i com gestionar-les.`,
        html: ads
          ? `<p>Aquest lloc no instal·la galetes pròpies. ${anCa}</p><p>Els anuncis de <strong>Google AdSense</strong> sí que poden fer servir galetes i identificadors de Google i dels seus socis publicitaris. Abans de fer-los servir et demanem permís amb l’avís de consentiment de Google, certificat per al marc TCF 2.2 d’IAB Europe. Pots acceptar, rebutjar o triar per finalitats, i canviar la decisió quan vulguis amb l’enllaç «Gestiona les galetes» del peu de pàgina.</p><p>Si rebutges, veuràs anuncis no personalitzats, que només fan servir galetes per limitar la freqüència i detectar frau. També pots esborrar o bloquejar les galetes des del navegador. Llista de socis i finalitats: <a href="https://policies.google.com/technologies/cookies" rel="noopener">política de galetes de Google</a>.</p>`
          : `<p>Aquest lloc <strong>no fa servir galetes</strong>: ni pròpies ni de tercers. ${anCa} No desem dades personals, per això no et mostrem cap avís.</p><p>Si en el futur s’hi incorporen anuncis, se’t demanarà consentiment amb l’avís certificat de Google (marc TCF 2.2) abans d’instal·lar cap galeta, i aquesta pàgina s’actualitzarà.</p>`,
      };
    case 'condiciones': {
      // Condiciones de venta de los productos digitales (productos.json): contenido digital sin soporte material
      const P = productosSitio();
      const lista = P.map((p) => `<li><strong>${p.nombre[lang] ?? p.nombre.es}</strong>: ${precio(p, lang)}</li>`).join('');
      const precioTxt = us
        ? 'Los precios están en dólares estadounidenses (USD) y son el importe final que pagas.'
        : es ? 'Los precios están en euros e incluyen el IVA.' : 'Els preus són en euros i inclouen l’IVA.';
      return es ? {
        titulo: `Condiciones de venta · ${n}`, descripcion: `Condiciones de compra de los productos digitales de ${n}: precio, pago, entrega, desistimiento y reembolsos.`,
        html: `<p>Estas condiciones se aplican a la compra de los productos digitales que vende <strong>${t.nombre}</strong> (NIF ${t.nif}, ${t.domicilio}) en <strong>${dom}</strong>. Contacto: <a href="mailto:${t.email}">${t.email}</a>.</p>
<h2>Qué compras</h2><p>Archivos descargables (hojas de cálculo en formato Excel y guías en PDF), es decir, <strong>contenido digital que no se entrega en un soporte material</strong>. Lo que incluye cada producto se describe en su página.</p><ul>${lista}</ul>
<h2>Precio y pago</h2><p>${precioTxt} El pago es único, sin suscripción, y se hace en la página segura de Stripe Payments Europe, Ltd. con tarjeta u otros medios que muestre Stripe. No vemos ni guardamos los datos de tu tarjeta. Stripe te envía el recibo por correo electrónico.</p>
<h2>Entrega</h2><p>Al terminar el pago, Stripe te lleva a la página de descarga, donde están los archivos. Guárdalos en tu ordenador o en tu nube. Si pierdes el enlace, escríbenos desde el correo de la compra y te lo enviamos.</p>
<h2>Derecho de desistimiento</h2><p>Como consumidor tienes, en general, 14 días naturales para desistir de una compra a distancia (art. 102 del Texto Refundido de la Ley General para la Defensa de los Consumidores y Usuarios, TRLGDCU). Este derecho <strong>no se aplica al contenido digital sin soporte material cuando la entrega empieza con tu consentimiento previo y expreso y sabiendo que con ello pierdes el derecho de desistimiento</strong> (art. 103.m TRLGDCU). Por eso, antes de pagar te pedimos que marques la casilla en la que solicitas el acceso inmediato y aceptas esa pérdida; la página de descarga te lo confirma.</p>
<h2>Reembolsos y garantía</h2><p>Si un archivo no se abre, está incompleto o no hace lo que dice su página, es una falta de conformidad: escríbenos a <a href="mailto:${t.email}">${t.email}</a> y lo corregimos o, si no es posible, te devolvemos el importe (arts. 114 y siguientes del TRLGDCU). Si pagaste dos veces por error, te devolvemos la compra duplicada. Las devoluciones se hacen al mismo medio de pago, a través de Stripe, en un plazo máximo de 14 días desde que las aceptamos.</p>
<h2>Actualizaciones</h2><p>Si cambian las cifras oficiales del año del producto, publicamos una versión nueva en la misma página de descarga, sin coste.</p>
<h2>Uso</h2><p>La compra te da una licencia personal para usar y modificar los archivos para ti o tu actividad. No puedes revenderlos ni publicarlos.</p>
<h2>Qué no es</h2><p>Los productos son herramientas de cálculo orientativas y modelos de documentos. <strong>No son asesoramiento fiscal, jurídico ni financiero</strong> y no sustituyen a un profesional ni a los programas oficiales.</p>
<h2>Uso de inteligencia artificial</h2><p>El contenido de los productos se ha preparado con ayuda de inteligencia artificial y se ha revisado con las fuentes oficiales que se citan en cada uno (BOE, Agencia Tributaria, Seguridad Social${us ? ', IRS y departamentos de impuestos estatales' : ''}). Las cifras salen de los mismos parámetros oficiales que usan las calculadoras del sitio.</p>
<h2>Ley aplicable</h2><p>Estas condiciones se rigen por la ley española. Si eres consumidor, puedes reclamar ante los tribunales de tu domicilio. Antes, escríbenos: casi todo se arregla con un correo.</p>`,
      } : {
        titulo: `Condicions de venda · ${n}`, descripcion: `Condicions de compra dels productes digitals de ${n}: preu, pagament, lliurament, desistiment i reemborsaments.`,
        html: `<p>Aquestes condicions s’apliquen a la compra dels productes digitals que ven <strong>${t.nombre}</strong> (NIF ${t.nif}, ${t.domicilio}) a <strong>${dom}</strong>. Contacte: <a href="mailto:${t.email}">${t.email}</a>.</p>
<h2>Què compres</h2><p>Fitxers descarregables (fulls de càlcul en format Excel i guies en PDF), és a dir, <strong>contingut digital que no es lliura en un suport material</strong>. El que inclou cada producte es descriu a la seva pàgina.</p><ul>${lista}</ul>
<h2>Preu i pagament</h2><p>${precioTxt} El pagament és únic, sense subscripció, i es fa a la pàgina segura de Stripe Payments Europe, Ltd. amb targeta o altres mitjans que mostri Stripe. No veiem ni desem les dades de la teva targeta. Stripe t’envia el rebut per correu electrònic.</p>
<h2>Lliurament</h2><p>En acabar el pagament, Stripe et porta a la pàgina de descàrrega, on hi ha els fitxers. Desa’ls a l’ordinador o al núvol. Si perds l’enllaç, escriu-nos des del correu de la compra i te l’enviem.</p>
<h2>Dret de desistiment</h2><p>Com a consumidor tens, en general, 14 dies naturals per desistir d’una compra a distància (art. 102 del Text refós de la Llei general per a la defensa dels consumidors i usuaris, TRLGDCU). Aquest dret <strong>no s’aplica al contingut digital sense suport material quan el lliurament comença amb el teu consentiment previ i exprés i sabent que així perds el dret de desistiment</strong> (art. 103.m TRLGDCU). Per això, abans de pagar et demanem que marquis la casella on sol·licites l’accés immediat i acceptes aquesta pèrdua; la pàgina de descàrrega t’ho confirma.</p>
<h2>Reemborsaments i garantia</h2><p>Si un fitxer no s’obre, és incomplet o no fa el que diu la seva pàgina, és una falta de conformitat: escriu-nos a <a href="mailto:${t.email}">${t.email}</a> i ho corregim o, si no és possible, et retornem l’import (arts. 114 i següents del TRLGDCU). Si vas pagar dues vegades per error, et retornem la compra duplicada. Les devolucions es fan al mateix mitjà de pagament, a través de Stripe, en un termini màxim de 14 dies des que les acceptem.</p>
<h2>Actualitzacions</h2><p>Si canvien les xifres oficials de l’any del producte, publiquem una versió nova a la mateixa pàgina de descàrrega, sense cost.</p>
<h2>Ús</h2><p>La compra et dona una llicència personal per fer servir i modificar els fitxers per a tu o la teva activitat. No els pots revendre ni publicar.</p>
<h2>Què no és</h2><p>Els productes són eines de càlcul orientatives i models de documents. <strong>No són assessorament fiscal, jurídic ni financer</strong> i no substitueixen un professional ni els programes oficials.</p>
<h2>Ús d’intel·ligència artificial</h2><p>El contingut dels productes s’ha preparat amb ajuda d’intel·ligència artificial i s’ha revisat amb les fonts oficials que se citen a cadascun (BOE, Agència Tributària, Seguretat Social). Les xifres surten dels mateixos paràmetres oficials que fan servir les calculadores del lloc.</p>
<h2>Llei aplicable</h2><p>Aquestes condicions es regeixen per la llei espanyola. Si ets consumidor, pots reclamar davant els tribunals del teu domicili. Abans, escriu-nos: gairebé tot s’arregla amb un correu.</p>`,
      };
    }
    case 'contacto': {
      // Página de contacto propia (la piden los revisores de AdSense y da confianza): correo, plazo y qué enviar
      const a = sitio.autor;
      return es ? {
        titulo: `Contacto · ${n}`, descripcion: `Cómo contactar con ${n}: correo, plazo de respuesta y qué datos enviar si un resultado no cuadra.`,
        html: `<p>${n} lo hace <strong>${a.nombre}</strong> (${t.domicilio}). La forma más rápida de hablar con nosotros es el correo: <a href="mailto:${t.email}?subject=${encodeURIComponent(n)}"><strong>${t.email}</strong></a>. Respondemos en uno o dos días laborables.</p>
<h2>Si un resultado no cuadra</h2><p>Escríbenos con la dirección de la página (el botón «Copiar enlace con estos datos» de cada calculadora la deja lista con tus cifras) y, si puedes, lo que te sale en ${us ? 'tu talón de pago o tu declaración' : X.comparar ?? 'tu nómina o tu liquidación'}. Revisamos el cálculo con la norma y, si hay un error, se corrige el mismo día y se anota la fecha en la página.</p>
<h2>Sugerencias y datos nuevos</h2><p>Si echas en falta una calculadora, una comunidad o una tabla, o ves que ha salido una norma nueva que cambia alguna cifra, cuéntanoslo: las peticiones repetidas pasan a la lista de la semana.</p>
<h2>Profesionales y prensa</h2><p>Para incrustar las calculadoras en tu web, consulta la página para profesionales. Las tablas de datos se pueden citar libremente enlazando a la página de origen.</p>
<h2>Lo que no hacemos</h2><p>No damos asesoramiento personalizado ni tramitamos ${us ? 'declaraciones' : 'nóminas, prestaciones ni declaraciones'}. Para tu caso concreto, consulta a ${us ? 'un preparador de impuestos' : 'un gestor, un graduado social o el organismo oficial'}.</p>
<p>Datos del titular: ${t.nombre}, NIF ${t.nif}, ${t.domicilio}.</p>`,
      } : {
        titulo: `Contacte · ${n}`, descripcion: `Com contactar amb ${n}: correu, termini de resposta i quines dades enviar si un resultat no quadra.`,
        html: `<p>${n} el fa <strong>${a.nombre}</strong> (${t.domicilio}). La manera més ràpida de parlar amb nosaltres és el correu: <a href="mailto:${t.email}?subject=${encodeURIComponent(n)}"><strong>${t.email}</strong></a>. Responem en un o dos dies feiners.</p>
<h2>Si un resultat no quadra</h2><p>Escriu-nos amb l’adreça de la pàgina (el botó «Copia l’enllaç amb aquestes dades» de cada calculadora la deixa a punt amb les teves xifres) i, si pots, el que et surt a ${X.comparar ?? 'la teva nòmina o la teva liquidació'}. Revisem el càlcul amb la norma i, si hi ha un error, es corregeix el mateix dia i s’anota la data a la pàgina.</p>
<h2>Suggeriments i dades noves</h2><p>Si trobes a faltar una calculadora, una comunitat o una taula, o veus que ha sortit una norma nova que canvia alguna xifra, explica-ho: les peticions repetides passen a la llista de la setmana.</p>
<h2>Professionals i premsa</h2><p>Per incrustar les calculadores al teu web, consulta la pàgina per a professionals. Les taules de dades es poden citar lliurement enllaçant a la pàgina d’origen.</p>
<h2>El que no fem</h2><p>No donem assessorament personalitzat ni tramitem nòmines, prestacions ni declaracions. Per al teu cas concret, consulta un gestor, un graduat social o l’organisme oficial.</p>
<p>Dades del titular: ${t.nombre}, NIF ${t.nif}, ${t.domicilio}.</p>`,
      };
    }
    default: {
      const a = sitio.autor;
      return es ? {
        titulo: `Quiénes somos y método · ${n}`, descripcion: `Quién hace ${n}, cómo se calculan los resultados, de dónde salen los datos y cómo se actualizan.`,
        html: `<h2>Quién está detrás</h2><p><strong>${a.nombre}</strong> · ${a.rol.es}. ${a.bio.es}</p>
${us ? METODO_US : X.metodo ? X.metodo : `<h2>Cómo calculamos</h2><p>Cada calculadora aplica paso a paso la norma que cita: el Estatuto de los Trabajadores, la Ley General de la Seguridad Social, la Ley y el Reglamento del IRPF, la Ley del IVA o la Ley General Tributaria. El método está publicado en cada página, debajo de la herramienta, con un ejemplo numérico.</p>
<h2>De dónde salen los datos</h2><p>Los parámetros (SMI, IPREM, bases y tipos de cotización, escalas del IRPF de cada comunidad, topes del paro, tramos de autónomos) están en archivos separados por país y año, cada uno con su fuente oficial: BOE, boletines autonómicos, Seguridad Social, SEPE y Agencia Tributaria. Cuando un año aún no tiene todos los datos publicados, se marca como <em>provisional</em> y se usan los vigentes más los cambios ya aprobados.</p>
<h2>Cómo se actualiza</h2><p>Cada semana se revisan el BOE y los boletines autonómicos. Si cambia una cifra, se actualiza el archivo de parámetros, se ejecutan más de 180 pruebas automáticas de cálculo y se vuelve a publicar el sitio; la fecha de cada página indica su última revisión.</p>`}
<h2 id="financiacion">Cómo nos financiamos</h2><p>Las calculadoras son gratis y lo seguirán siendo. El sitio se paga con publicidad de Google AdSense y, en algunas páginas, con un enlace patrocinado a un servicio relacionado (${X.patrocinio ?? 'gestoría, facturación, banca para autónomos'}), siempre marcado como «Publicidad». Si contratas desde ese enlace cobramos una comisión y tu precio no cambia. Ningún anunciante influye en los cálculos ni en el orden de las calculadoras. También vendemos algunas plantillas propias (Excel y PDF) que se anuncian como «De ${n}» bajo el resultado: hechas con los mismos parámetros oficiales que las calculadoras.</p>
<h2>Uso de inteligencia artificial</h2><p>El código y los borradores de los textos se preparan con ayuda de inteligencia artificial. Las cifras no las genera la IA: salen de la normativa y de las pruebas automáticas, y el editor revisa por muestreo las páginas nuevas cada semana.</p>
<h2>Errores y contacto</h2><p>Si ves un resultado que no cuadra con ${us ? 'tu talón de pago o tu declaración' : X.comparar ?? 'tu nómina o tu liquidación'}, escribe a <a href="mailto:${t.email}">${t.email}</a> con los datos del cálculo: se revisa y, si hay error, se corrige el mismo día.</p>`,
      } : {
        titulo: `Qui som i mètode · ${n}`, descripcion: `Qui fa ${n}, com es calculen els resultats, d’on surten les dades i com s’actualitzen.`,
        html: `<h2>Qui hi ha al darrere</h2><p><strong>${a.nombre}</strong> · ${a.rol.ca}. ${a.bio.ca}</p>
${X.metodo ? X.metodo : `<h2>Com calculem</h2><p>Cada calculadora aplica pas a pas la norma que cita: l’Estatut dels Treballadors, la Llei general de la Seguretat Social, la Llei i el Reglament de l’IRPF, la Llei de l’IVA o la Llei general tributària. El mètode està publicat a cada pàgina, sota l’eina, amb un exemple numèric.</p>
<h2>D’on surten les dades</h2><p>Els paràmetres (SMI, IPREM, bases i tipus de cotització, escales de l’IRPF de cada comunitat, límits de l’atur, trams d’autònoms) són en fitxers separats per país i any, cadascun amb la seva font oficial: BOE, butlletins autonòmics, Seguretat Social, SEPE i Agència Tributària. Quan un any encara no té totes les dades publicades, es marca com a <em>provisional</em> i s’utilitzen les vigents més els canvis ja aprovats.</p>
<h2>Com s’actualitza</h2><p>Cada setmana es revisen el BOE i els butlletins autonòmics. Si canvia una xifra, s’actualitza el fitxer de paràmetres, s’executen més de 180 proves automàtiques de càlcul i es torna a publicar el lloc; la data de cada pàgina indica la seva última revisió.</p>`}
<h2 id="financiacion">Com ens financem</h2><p>Les calculadores són gratuïtes i ho continuaran sent. El lloc es paga amb publicitat de Google AdSense i, en algunes pàgines, amb un enllaç patrocinat a un servei relacionat (${X.patrocinio ?? 'gestoria, facturació, banca per a autònoms'}), sempre marcat com a «Publicitat». Si contractes des d’aquest enllaç cobrem una comissió i el teu preu no canvia. Cap anunciant influeix en els càlculs ni en l’ordre de les calculadores. També venem algunes plantilles pròpies (Excel i PDF) que s’anuncien com a «De ${n}» sota el resultat: fetes amb els mateixos paràmetres oficials que les calculadores.</p>
<h2>Ús d’intel·ligència artificial</h2><p>El codi i els esborranys dels textos es preparen amb ajuda d’intel·ligència artificial. Les xifres no les genera la IA: surten de la normativa i de les proves automàtiques, i l’editor revisa per mostreig les pàgines noves cada setmana.</p>
<h2>Errors i contacte</h2><p>Si veus un resultat que no quadra amb ${X.comparar ?? 'la teva nòmina o la teva liquidació'}, escriu a <a href="mailto:${t.email}">${t.email}</a> amb les dades del càlcul: es revisa i, si hi ha error, es corregeix el mateix dia.</p>`,
      };
    }
  }
}

// ——— Condiciones de la suscripción al widget para profesionales («Para profesionales», #condiciones) ———
// Al final del archivo y aparte del resto, para no chocar con otros cambios. Precios finales con IVA (MARCAS.md §3).
export function condicionesWidget(lang: Lang, p: { pro: number; proAnio: number; agencia: number; portal?: string }): string {
  const t = sitio.titular;
  const base = (x: number) => (x / 1.21).toFixed(2).replace('.', ',');
  const es = lang === 'es';
  const portal = p.portal ? `<a href="${p.portal}" rel="noopener">${es ? 'portal de cliente' : 'portal de client'}</a>` : es ? 'portal de cliente de Stripe' : 'portal de client de Stripe';
  return es
    ? `<h3>Quién presta el servicio</h3><p>${t.nombre}, NIF ${t.nif}, ${t.domicilio}. Contacto: <a href="mailto:${t.email}">${t.email}</a>. El cobro lo gestiona Stripe Payments Europe, Ltd.: nunca vemos los datos de tu tarjeta.</p>
<h3>Precio</h3><p>Los precios son finales e incluyen el IVA del 21 %: plan Profesional, ${p.pro} € al mes (${base(p.pro)} € + IVA) o ${p.proAnio} € al año (${base(p.proAnio)} € + IVA); plan Agencia, ${p.agencia} € al mes (${base(p.agencia)} € + IVA). En cada cobro recibes la factura por correo, con tu NIF si lo indicas al pagar. El plan Gratis no tiene coste ni caduca.</p>
<h3>Renovación</h3><p>La suscripción se renueva sola al final de cada mes o de cada año, al mismo precio, hasta que la canceles. Si algún día cambia el precio, te avisamos por correo con 30 días de antelación y puedes cancelar antes sin coste.</p>
<h3>Cancelación en un clic</h3><p>Cancelas cuando quieras desde el ${portal} (el enlace está en cada recibo), con un solo clic, sin llamadas ni preguntas. El widget sigue sin enlace hasta el final del periodo pagado; después vuelve solo a la versión gratis, con enlace, sin que tengas que tocar tu web. No se devuelve la parte no usada del periodo, salvo en el desistimiento.</p>
<h3>Desistimiento</h3><p>Si contratas como consumidor, tienes 14 días naturales para desistir y te devolvemos el importe íntegro: basta un correo a ${t.email}. Si contratas como empresa o profesional, también te devolvemos el primer cobro si lo pides en esos 14 días.</p>
<h3>Qué incluye</h3><p>Marca blanca (sin el enlace a nuestra web) en los dominios contratados (1 en Profesional y hasta 10 en Agencia), tu logo, tus colores y un aviso por correo cuando cambie una norma que afecte a las calculadoras (SMI, IRPF, cotizaciones, IVA…). Los resultados son orientativos: el widget no es asesoramiento, y lo que publicas en tu web es responsabilidad tuya. Procuramos un servicio continuo, pero no garantizamos una disponibilidad concreta.</p>
<h3>Ley aplicable</h3><p>Estas condiciones se rigen por la ley española.</p>`
    : `<h3>Qui presta el servei</h3><p>${t.nombre}, NIF ${t.nif}, ${t.domicilio}. Contacte: <a href="mailto:${t.email}">${t.email}</a>. El cobrament el gestiona Stripe Payments Europe, Ltd.: mai no veiem les dades de la teva targeta.</p>
<h3>Preu</h3><p>Els preus són finals i inclouen l’IVA del 21 %: pla Professional, ${p.pro} € al mes (${base(p.pro)} € + IVA) o ${p.proAnio} € l’any (${base(p.proAnio)} € + IVA); pla Agència, ${p.agencia} € al mes (${base(p.agencia)} € + IVA). A cada cobrament reps la factura per correu, amb el teu NIF si l’indiques en pagar. El pla Gratuït no té cost ni caduca.</p>
<h3>Renovació</h3><p>La subscripció es renova sola al final de cada mes o de cada any, al mateix preu, fins que la cancel·lis. Si algun dia canvia el preu, t’avisem per correu amb 30 dies d’antelació i pots cancel·lar abans sense cost.</p>
<h3>Cancel·lació en un clic</h3><p>Cancel·les quan vulguis des del ${portal} (l’enllaç és a cada rebut), amb un sol clic, sense trucades ni preguntes. El giny continua sense enllaç fins al final del període pagat; després torna sol a la versió gratuïta, amb enllaç, sense que hagis de tocar el teu web. No es retorna la part no utilitzada del període, llevat del desistiment.</p>
<h3>Desistiment</h3><p>Si contractes com a consumidor, tens 14 dies naturals per desistir i et retornem l’import íntegre: n’hi ha prou amb un correu a ${t.email}. Si contractes com a empresa o professional, també et retornem el primer cobrament si ho demanes en aquests 14 dies.</p>
<h3>Què inclou</h3><p>Marca blanca (sense l’enllaç al nostre web) als dominis contractats (1 al Professional i fins a 10 a l’Agència), el teu logo, els teus colors i un avís per correu quan canviï una norma que afecti les calculadores (SMI, IRPF, cotitzacions, IVA…). Els resultats són orientatius: el giny no és assessorament, i el que publiques al teu web és responsabilitat teva. Procurem un servei continu, però no garantim una disponibilitat concreta.</p>
<h3>Llei aplicable</h3><p>Aquestes condicions es regeixen per la llei espanyola.</p>`;
}
