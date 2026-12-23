/** Regles pròpies de detecció de calcs del castellà. Complementen LanguageTool quan no hi ha connexió i serveixen per a la pràctica de
 *  «detectar castellanismes». Cada regla cita la fitxa de contenido/regles. `segur: false` = la forma pot ser correcta segons el context
 *  o el registre (la GIEC l'admet, és col·loquial…): es mostra com a «possible error», no compta com a error segur ni baixa la nota
 *  (lib/correccio/index.ts). Les entrades amb `segur: false` i missatge buit són formes correctes que s'assemblen a errors: no es marquen. */
export type ErrorText = { offset: number; length: number; fragment: string; forma: string; regla: string; missatge: { ca: string; es: string }; segur: boolean; origen: 'regles' | 'lt' | 'llm' };

type R = { re: RegExp; forma: string | ((m: RegExpExecArray) => string); regla: string; ca: string; es: string; segur?: boolean };
// El guionet també frena: «agafar-lo que encara era calent» no és «lo que».
const w = (s: string, flags = 'giu') => new RegExp(`(?<![\\p{L}·'-])(?:${s})(?![\\p{L}])`, flags);
/** Un infinitiu darrere (amb pronom enclític o sense): «tinc que anar», «hi ha que dir-ho». Sense, «que» sol ser un relatiu o una conjunció. */
const INFINITIU = "(?= (?:no )?\\p{L}*(?:ar|er|ir|ur|re|dur|dir)(?:-\\p{L}+|'\\p{L}+)*(?!\\p{L}))";
const TENIR_QUE: Record<string, string> = {
  tinc: 'he de', tens: 'has de', té: 'ha de', tenim: 'hem de', teniu: 'heu de', tenen: 'han de', tenia: 'havia de', tenies: 'havies de', teníem: 'havíem de', teníeu: 'havíeu de', tenien: 'havien de',
  tindré: 'hauré de', tindràs: 'hauràs de', tindrà: 'haurà de', tindrem: 'haurem de', tindreu: 'haureu de', tindran: 'hauran de', tindria: 'hauria de', tindries: 'hauries de', tindríem: 'hauríem de', tindríeu: 'hauríeu de', tindrien: 'haurien de',
  tingui: 'hagi de', tinguis: 'hagis de', tinguem: 'hàgim de', tingueu: 'hàgiu de', tinguin: 'hagin de', tingués: 'hagués de', tinguessin: 'haguessin de', tingut: 'hagut de', tenint: 'havent de', tenir: 'haver de',
};
const HI_HA_QUE: Record<string, string> = { 'hi ha': 'cal', 'hi havia': 'calia', 'hi haurà': 'caldrà', 'hi hauria': 'caldria', 'hi hagi': 'calgui', 'hi va haver': 'va caldre' };
const ADONAR: Record<string, string> = {
  'em dono': "me n'adono", 'et dones': "te n'adones", 'es dona': "se n'adona", 'ens donem': "ens n'adonem", 'us doneu': "us n'adoneu", 'es donen': "se n'adonen",
  "m'he donat": "me n'he adonat", "t'has donat": "te n'has adonat", "s'ha donat": "se n'ha adonat", 'ens hem donat': "ens n'hem adonat", 'us heu donat': "us n'heu adonat", "s'han donat": "se n'han adonat",
  'em vaig donar': "me'n vaig adonar", 'et vas donar': "te'n vas adonar", 'es va donar': "se'n va adonar", 'ens vam donar': "ens en vam adonar", 'us vau donar': "us en vau adonar", 'es van donar': "se'n van adonar",
  'em donava': "me n'adonava", 'es donava': "se n'adonava", 'es donaven': "se n'adonaven",
};
const INVARIABLES_L = "universitat|unió|unitat|utilitat|humitat|humanitat|idea|història|informació|importància|inscripció|iniciativa|igualtat|identitat|hipoteca|intenció|il·lusió|imatge|indústria|influència|inversió|investigació|instal·lació|institució|instrucció|integració|interpretació|intervenció|introducció|invitació|italiana|usuària|urbanització|urgència|higiene|imaginació|incidència|infermera|infecció|infància|immigració|immobiliària";

export const REGLES: R[] = [
  { re: w("(?:té|tenen|tenia|tenien|tindrà|tindria|tenir) (?:res |molt |poc |alguna cosa )?que veure(?= amb)"), forma: (m) => m[0].toLowerCase().replace('que veure', 'a veure'), regla: 'calcs-sintactics', ca: '«Tenir que veure amb» és un calc: «tenir a veure amb».', es: '«Tenir que veure amb» es un calco: «tenir a veure amb».' },
  { re: w(`(?:${Object.keys(TENIR_QUE).join('|')}) que${INFINITIU}(?! veure amb)`), forma: (m) => TENIR_QUE[m[0].toLowerCase().split(' ')[0]] ?? 'haver de', regla: 'perifrasis-obligacio', ca: "«Tenir que» és un calc: l'obligació es diu amb «haver de» o «caldre».", es: '«Tenir que» es un calco: la obligación se dice con «haver de» o «caldre».' },
  { re: w(`(?:${Object.keys(HI_HA_QUE).join('|')}) que${INFINITIU}`), forma: (m) => HI_HA_QUE[m[0].toLowerCase().replace(/ que$/, '')] ?? 'cal', regla: 'perifrasis-obligacio', ca: '«Hi ha que» és un calc de «hay que»: digues «cal» o «s\'ha de».', es: '«Hi ha que» es un calco de «hay que»: di «cal» o «s\'ha de».' },
  { re: w('per lo que'), forma: 'pel que', regla: 'calcs-sintactics', ca: "L'article neutre «lo» no existeix en català: «pel que».", es: 'El artículo neutro «lo» no existe en catalán: «pel que».' },
  { re: w('lo que'), forma: 'el que', regla: 'calcs-sintactics', ca: "L'article neutre «lo» no existeix en català: «el que», «això que», «allò que».", es: 'El artículo neutro «lo» no existe en catalán: «el que», «això que», «allò que».' },
  { re: w('lo(?= (?:més|menys|altre|primer|segon|darrer|últim|contrari|bo|dolent|millor|pitjor|important|normal|únic|mateix|màxim|mínim|principal|essencial|greu|lògic|just)(?!\\p{L}))'), forma: 'el', regla: 'calcs-sintactics', ca: "«Lo» + adjectiu és un calc: «el bo», «el millor», «el més important» o «allò important».", es: '«Lo» + adjetivo es un calco: «el bo», «el millor» o «allò important».' },
  { re: w('a nivell de(?! (?:mar|terra|carrer|sòl|superfície|calçada|vorera|planta|la vista|l\'aigua)(?!\\p{L}))'), forma: 'pel que fa a', regla: 'calcs-sintactics', ca: "«A nivell de» només és correcte amb sentit físic (a nivell del mar). Digues «pel que fa a», «en l'àmbit de».", es: '«A nivell de» solo es correcto en sentido físico. Di «pel que fa a», «en l\'àmbit de».' },
  { re: w("(?<!(?:és|era|fou|serà|sigui|estat|ésser|ser|són|eren|seran|siguin|estats) )degut a(?! que)(?=\\s)"), forma: 'a causa de', regla: 'calcs-sintactics', ca: '«Degut a» com a locució causal l\'admet la GIEC, però en registre formal és preferible «a causa de», «per» o «gràcies a». Com a participi concordat («retards deguts a la vaga») és sempre correcte.', es: '«Degut a» como locución causal lo admite la GIEC, pero en registro formal es preferible «a causa de», «per» o «gràcies a». Como participio concordado («retards deguts a la vaga») es siempre correcto.', segur: false },
  { re: w('en base a'), forma: "d'acord amb", regla: 'calcs-sintactics', ca: "«En base a» és un calc: «d'acord amb», «segons», «a partir de», «basant-se en».", es: '«En base a» es un calco: «d\'acord amb», «segons», «a partir de».' },
  { re: w("(?:d')?algo"), forma: (m) => (m[0].toLowerCase() === 'algo' ? 'alguna cosa' : "d'alguna cosa"), regla: 'calcs-sintactics-2', ca: '«Algo» no és català: «alguna cosa», «res» (en interrogatives), «una mica».', es: '«Algo» no es catalán: «alguna cosa», «res», «una mica».' },
  { re: w('varis|vàries|varios|varias'), forma: 'diversos', regla: 'calcs-sintactics-2', ca: '«Varis» com a quantificador és un calc: «diversos», «uns quants», «alguns».', es: '«Varis» como cuantificador es un calco: «diversos», «uns quants», «alguns».' },
  { re: w('quant més|quant menys|quant major|quant menor'), forma: (m) => m[0].toLowerCase().replace('quant', 'com'), regla: 'calcs-sintactics-2', ca: '«Quant més… més» és un calc: «com més… més».', es: '«Quant més… més» es un calco: «com més… més».' },
  { re: w('bueno'), forma: 'bé', regla: 'barbarismes-lexic-1', ca: '«Bueno» és un barbarisme: «bé», «d\'acord», «doncs».', es: '«Bueno» es un barbarismo: «bé», «d\'acord», «doncs».' },
  { re: w('vale'), forma: "d'acord", regla: 'barbarismes-lexic-1', ca: '«Vale» és un barbarisme: «d\'acord», «entesos», «molt bé».', es: '«Vale» es un barbarismo: «d\'acord», «entesos».' },
  { re: w('pues'), forma: 'doncs', regla: 'barbarismes-lexic-1', ca: '«Pues» no és català: «doncs» (però «doncs» mai amb valor causal).', es: '«Pues» no es catalán: «doncs» (nunca con valor causal).' },
  { re: w('hasta'), forma: 'fins a', regla: 'barbarismes-lexic-1', ca: '«Hasta» és un barbarisme: «fins», «fins a», «fins i tot».', es: '«Hasta» es un barbarismo: «fins», «fins a», «fins i tot».' },
  { re: w('entonces'), forma: 'aleshores', regla: 'barbarismes-lexic-1', ca: '«Entonces» no és català: «aleshores», «llavors», «doncs».', es: '«Entonces» no es catalán: «aleshores», «llavors».' },
  { re: w('menos mal|menys mal'), forma: 'sort que', regla: 'barbarismes-lexic-1', ca: '«Menys mal» és un calc: «sort que», «encara sort», «encara bo».', es: '«Menys mal» es un calco: «sort que», «encara sort».' },
  { re: w('desde luego'), forma: 'i tant', regla: 'barbarismes-lexic-1', ca: '«Desde luego» és castellà: «i tant», «és clar», «per descomptat».', es: '«Desde luego» es castellano: «i tant», «és clar».' },
  { re: w('a lo millor'), forma: 'potser', regla: 'barbarismes-lexic-1', ca: '«A lo millor» és un calc: «potser», «tal vegada», «si de cas».', es: '«A lo millor» es un calco: «potser», «tal vegada».' },
  { re: w('inclús'), forma: 'fins i tot', regla: 'barbarismes-lexic-1', ca: 'En registre formal, val més «fins i tot» que «inclús».', es: 'En registro formal, mejor «fins i tot» que «inclús».', segur: false },
  { re: w(`(?:${Object.keys(ADONAR).join('|')}) compte`), forma: (m) => ADONAR[m[0].toLowerCase().replace(/ compte$/, '')] ?? "adonar-se'n", regla: 'barbarismes-lexic-2', ca: '«Donar-se compte» és un calc: «adonar-se (de)».', es: '«Donar-se compte» es un calco: «adonar-se (de)».' },
  { re: w("donar-se compte|donar-me compte|donar-te compte|donar-nos compte|donar-vos compte|donant-se compte|adonar-se compte"), forma: 'adonar-se', regla: 'barbarismes-lexic-2', ca: '«Donar-se compte» és un calc: «adonar-se (de)».', es: '«Donar-se compte» es un calco: «adonar-se (de)».' },
  { re: w('apret[ao]|apretar|apreten|apretem|apreteu|apretava|apretat'), forma: 'prémer', regla: 'barbarismes-lexic-2', ca: '«Apretar» no és normatiu: «prémer», «estrènyer», «pitjar».', es: '«Apretar» no es normativo: «prémer», «estrènyer», «pitjar».' },
  { re: w("assentar-se|m'assento|t'assentes|s'assenta|ens assentem|us assenteu|s'assenten|assenta't|assenteu-vos"), forma: "asseure's", regla: 'barbarismes-lexic-2', ca: '«Assentar-se» amb el sentit de seure és un calc: «asseure\'s», «seure» (és correcte amb el sentit d\'establir-se: «la família es va assentar a Lleida»).', es: '«Assentar-se» con el sentido de sentarse es un calco: «asseure\'s», «seure» (es correcto con el sentido de establecerse).', segur: false },
  { re: w("enterar-se|m'entero|t'enteres|s'entera|ens enterem|us entereu|s'enteren|enterat|enterada"), forma: 'assabentar-se', regla: 'barbarismes-lexic-2', ca: '«Enterar-se» és un barbarisme: «assabentar-se», «saber».', es: '«Enterar-se» es un barbarismo: «assabentar-se», «saber».' },
  { re: w('recolz(?:a|o|es|em|eu|en|ar|at|ada|ava)(?= (?:la|el|les|els|aquesta|aquest|una|un) (?:proposta|decisió|idea|candidat|candidata|mesura|iniciativa|projecte|reforma|moció|petició))'), forma: 'donar suport a', regla: 'barbarismes-lexic-2', ca: '«Recolzar una proposta» és un calc: «donar suport a», «fer costat a». «Recolzar» és físic (recolzar-se a la paret).', es: '«Recolzar una proposta» es un calco: «donar suport a». «Recolzar» es físico.' },
  { re: w('tenir ganes de'), forma: 'tenir ganes de', regla: 'barbarismes-lexic-2', ca: '', es: '', segur: false },
  { re: w('composar'), forma: 'compondre', regla: 'lexic-parelles', ca: '«Composar» vol dir imposar una sanció. Per a música o parts: «compondre».', es: '«Composar» significa imponer una sanción. Para música o partes: «compondre».' },
  { re: w('trobar en falta|trobo en falta|trobem en falta|trobar a faltar?'), forma: 'trobar a faltar', regla: 'lexic-parelles', ca: '', es: '', segur: false },
  { re: w('sentir (?:la ràdio|la música|el programa|les notícies|la conferència)'), forma: 'escoltar', regla: 'lexic-parelles', ca: '«Sentir» és percebre; parar atenció és «escoltar».', es: '«Sentir» es percibir; prestar atención es «escoltar».', segur: false },
  { re: w("número (?:de|d') ?(?:persones|casos|pacients|alumnes|habitants|treballadors|treballadores|usuaris|usuàries|visitants|estudiants|famílies|empreses|morts|ferits|vegades|hores|dies|anys|places|sol·licituds|inscrits|participants|vots|accidents|incidències|queixes|consultes|visites)"), forma: 'nombre de', regla: 'lexic-parelles', ca: '«Número» és la xifra concreta; la quantitat és «nombre».', es: '«Número» es la cifra concreta; la cantidad es «nombre».', segur: false },
  { re: w('medi ambient'), forma: 'medi ambient', regla: 'lexic-parelles', ca: '', es: '', segur: false },
  { re: w('plaç|plaços'), forma: 'termini', regla: 'lexic-precisio-registre', ca: '«Plaç» no existeix: «termini».', es: '«Plaç» no existe: «termini».' },
  { re: w('despedir|despedit|despedida|despedeix|despedeixen|despedim'), forma: 'acomiadar', regla: 'lexic-precisio-registre', ca: '«Despedir» és un barbarisme: «acomiadar».', es: '«Despedir» es un barbarismo: «acomiadar».' },
  { re: w('quedar-se amb|em quedo amb|es queda amb|ens quedem amb'), forma: 'quedar-se', regla: 'lexic-precisio-registre', ca: '', es: '', segur: false },
  { re: w('aconteixement|aconteixements'), forma: 'esdeveniment', regla: 'lexic-precisio-registre', ca: '«Aconteixement» és un barbarisme: «esdeveniment», «fet».', es: '«Aconteixement» es un barbarismo: «esdeveniment», «fet».' },
  { re: w('entremig|entremitj'), forma: 'enmig', regla: 'barbarismes-lexic-2', ca: '', es: '', segur: false },
  { re: w('tamany'), forma: 'mida', regla: 'barbarismes-lexic-1', ca: '«Tamany» és un barbarisme: «mida», «grandària».', es: '«Tamany» es un barbarismo: «mida», «grandària».' },
  { re: w('adiós|adios'), forma: 'adeu', regla: 'barbarismes-lexic-1', ca: '«Adiós» és castellà: «adeu».', es: '«Adiós» es castellano: «adeu».' },
  { re: w('sin embargo'), forma: 'tanmateix', regla: 'frases-fetes-connectors', ca: '«Sin embargo» és castellà: «tanmateix», «no obstant això», «això no obstant».', es: '«Sin embargo» es castellano: «tanmateix», «no obstant això».' },
  { re: w('per lo tant'), forma: 'per tant', regla: 'calcs-sintactics', ca: '«Per lo tant» és un calc: «per tant».', es: '«Per lo tant» es un calco: «per tant».' },
  { re: w('(?:d?els mateixos|(?:de )?les mateixes|(?:d|a)?el mateix|(?:de |a )?la mateixa)(?=\\s*(?:[,.;:)]|$))'), forma: 'aquests', regla: 'calcs-sintactics-2', ca: '«El mateix» com a pronom anafòric (…i el seu ús) és un calc: «aquest», «el seu ús», «en», «hi».', es: '«El mateix» como pronombre anafórico es un calco: «aquest», pronombre.', segur: false },
  { re: w('al (?:arribar|sortir|acabar|entrar|començar|veure|saber|rebre|finalitzar|tornar)'), forma: (m) => m[0].toLowerCase().replace(/^al /, 'en '), regla: 'calcs-sintactics-2', ca: "«Al» + infinitiu amb valor temporal: la GIEC prefereix «en» + infinitiu («en arribar»). «Al» s'admet en registres informals.", es: '«Al» + infinitivo temporal: la GIEC prefiere «en» + infinitivo. «Al» se admite en registros informales.', segur: false },
  { re: /(?<=\p{L}[,;] )doncs(?!,| bé)(?= (?:\S+ ){0,3}(?:no|ja|encara|sempre|mai|ha|he|han|hi|és|són|era|està|estic|estava|tenia|tenim|tinc|té)(?!\p{L}))/giu, forma: 'perquè', regla: 'calcs-sintactics', ca: '«Doncs» no pot introduir una causa (calc de «pues»): «perquè», «ja que», «atès que».', es: '«Doncs» no puede introducir una causa (calco de «pues»): «perquè», «ja que».', segur: false },
  { re: w("perque"), forma: 'perquè', regla: 'accents-regles', ca: '«Perquè» (causal o final) porta accent; «per què» (interrogatiu) va separat.', es: '«Perquè» lleva acento; «per què» interrogativo va separado.' },
  { re: w("no se(?= (?:que|si|com|quan|on|res)(?!\\p{L}))"), forma: 'no sé', regla: 'accent-diacritic-dieresi', ca: '«Sé» (del verb saber) porta accent diacrític; «se» és el pronom.', es: '«Sé» (saber) lleva acento diacrítico; «se» es el pronombre.' },
  { re: w("(?<!(?:un|cada|aquest|aquell|el|al|del|primer|segon|tercer|darrer|últim|proper|pròxim|per|fa|\\d+) )mes(?= (?:gran|petit|bo|dolent|important|car|barat|alt|baix|ràpid|lent|fàcil|difícil|tard|aviat|lluny|a prop)(?!\\p{L}))"), forma: 'més', regla: 'accent-diacritic-dieresi', ca: '«Més» (quantitat) porta accent diacrític; «mes» és el període de l\'any.', es: '«Més» (cantidad) lleva acento diacrítico; «mes» es el periodo del año.' },
  { re: w("(?:aquest|aquesta|el|la|un|una|l') ?(?:ciutat|poble|casa|empresa|escola|hospital|carrer|zona|barri|país|oficina|botiga|edifici|sala|classe) (?:es|son|està|estan)(?= (?:molt|força|bastant|massa)(?!\\p{L}))"), forma: 'és', regla: 'accent-diacritic-dieresi', ca: '', es: '', segur: false },
  { re: w("(?<!\\S)es(?= (?:un|una|el|la|molt|força|bastant|massa|important|necessari|possible|cert|evident|clar|difícil|fàcil|millor|pitjor|veritat|bo|dolent|aquí|allà|així)(?!\\p{L}))"), forma: 'és', regla: 'accent-diacritic-dieresi', ca: '«És» (del verb ser) porta accent diacrític; «es» és el pronom.', es: '«És» (ser) lleva acento diacrítico; «es» es el pronombre.', segur: false },
  { re: w("amb lo"), forma: 'amb el', regla: 'calcs-sintactics', ca: "L'article neutre «lo» no existeix: «amb el que», «amb això».", es: 'El artículo neutro «lo» no existe: «amb el que», «amb això».' },
  { re: w("lo (?:qual|seu|seva|nostre|vostre|de|important)"), forma: (m) => m[0].toLowerCase().replace(/^lo /, 'el '), regla: 'calcs-sintactics', ca: "L'article neutre «lo» no existeix en català normatiu.", es: 'El artículo neutro «lo» no existe en catalán normativo.' },
  { re: w("tenir en compte|tingui en compte|tingueu en compte|tenint en compte"), forma: 'tenir en compte', regla: 'frases-fetes-connectors', ca: '', es: '', segur: false },
  { re: w("abans de res"), forma: 'abans que res', regla: 'frases-fetes-connectors', ca: 'Val més «abans que res» o «primer de tot».', es: 'Mejor «abans que res» o «primer de tot».', segur: false },
  { re: w("en quant a"), forma: 'quant a', regla: 'frases-fetes-connectors', ca: '«En quant a» és un calc: «quant a», «pel que fa a».', es: '«En quant a» es un calco: «quant a», «pel que fa a».' },
  { re: w("tal i com"), forma: 'tal com', regla: 'frases-fetes-connectors', ca: '«Tal i com» és un calc: «tal com».', es: '«Tal i com» es un calco: «tal com».' },
  { re: w("per a que"), forma: 'perquè', regla: 'per-per-a', ca: "«Per a que» no és normatiu: la finalitat amb verb conjugat és «perquè» (+ subjuntiu).", es: '«Per a que» no es normativo: la finalidad con verbo conjugado es «perquè» (+ subjuntivo).' },
  { re: w("per a(?= (?:què|res|tant|sempre|lo)(?!\\p{L}))"), forma: 'per', regla: 'per-per-a', ca: '', es: '', segur: false },
  { re: w("s'ha de tenir que|ha de que"), forma: 'ha de', regla: 'perifrasis-obligacio', ca: '', es: '', segur: false },
  { re: w("doncs bé"), forma: 'doncs bé', regla: 'frases-fetes-connectors', ca: '', es: '', segur: false },
  { re: w("cada vegada més|cada cop més"), forma: 'cada vegada més', regla: 'frases-fetes-connectors', ca: '', es: '', segur: false },
  { re: w("fer-se amb"), forma: 'aconseguir', regla: 'barbarismes-lexic-2', ca: '«Fer-se amb» (apoderar-se) és un calc: «aconseguir», «apoderar-se de», «fer-se seu». És correcte amb el sentit de tractar-se amb algú.', es: '«Fer-se amb» (hacerse con) es un calco: «aconseguir», «apoderar-se de». Es correcto con el sentido de tratarse con alguien.', segur: false },
  { re: w("tenir lloc"), forma: 'tenir lloc', regla: 'frases-fetes-connectors', ca: '', es: '', segur: false },
  { re: w("[Ee]n plan"), forma: 'en pla', regla: 'barbarismes-lexic-1', ca: '«En plan» és castellà col·loquial: «en pla», «com si», «tipus».', es: '«En plan» es castellano coloquial.', segur: false },
  { re: w("ademés|ademes"), forma: 'a més', regla: 'barbarismes-lexic-1', ca: '«Ademés» no és català: «a més», «a més a més».', es: '«Ademés» no es catalán: «a més».' },
  { re: w("mentres"), forma: 'mentre', regla: 'barbarismes-lexic-1', ca: '«Mentres» no és normatiu: «mentre», «mentrestant».', es: '«Mentres» no es normativo: «mentre», «mentrestant».' },
  { re: w("tonteria|tonteries"), forma: 'ximpleria', regla: 'barbarismes-lexic-1', ca: '«Tonteria» és un barbarisme: «ximpleria», «bestiesa».', es: '«Tonteria» es un barbarismo: «ximpleria», «bestiesa».' },
  { re: w("cumplir|cumpleix|cumplim|cumplit"), forma: 'complir', regla: 'ortografia-b-v-g-j', ca: '«Cumplir» és un barbarisme: «complir».', es: '«Cumplir» es un barbarismo: «complir».' },
  { re: w("recolzament"), forma: 'suport', regla: 'barbarismes-lexic-2', ca: 'Per a una proposta o una persona, val més «suport» que «recolzament».', es: 'Para una propuesta o una persona, mejor «suport» que «recolzament».', segur: false },
  { re: w("reflexar|reflexa|reflexen|reflexat"), forma: 'reflectir', regla: 'lexic-precisio-registre', ca: '«Reflexar» no existeix: «reflectir».', es: '«Reflexar» no existe: «reflectir».' },
  { re: w("nombrar|nombrat|nombren"), forma: 'anomenar', regla: 'lexic-parelles', ca: '«Nombrar» no vol dir posar nom ni designar: «anomenar» (dir el nom) o «nomenar» (designar per a un càrrec).', es: '«Nombrar» no significa poner nombre ni designar: «anomenar» o «nomenar».', segur: false },
  { re: w("sentar"), forma: 'asseure', regla: 'barbarismes-lexic-2', ca: '', es: '', segur: false },
  { re: w("tindre"), forma: 'tenir', regla: 'verbs-incoatius-irregulars', ca: '«Tindre» és col·loquial: l\'estàndard és «tenir» (en valencià s\'admet «tindre»).', es: '«Tindre» es coloquial; el estándar es «tenir».', segur: false },
  { re: w("vindre"), forma: 'venir', regla: 'verbs-incoatius-irregulars', ca: '«Vindre» és col·loquial: l\'estàndard és «venir».', es: '«Vindre» es coloquial; el estándar es «venir».', segur: false },
  { re: w("poguer"), forma: 'poder', regla: 'verbs-velaritzats', ca: '«Poguer» no és normatiu: «poder».', es: '«Poguer» no es normativo: «poder».' },
  { re: w("sapiguer"), forma: 'saber', regla: 'verbs-velaritzats', ca: '«Sapiguer» no és normatiu: «saber» (però «sàpiga», «sapiguem», «sapigueu» sí que són formes de subjuntiu correctes).', es: '«Sapiguer» no es normativo: «saber» (pero «sàpiga», «sapiguem», «sapigueu» sí son formas de subjuntivo correctas).' },
  { re: w("hi han(?! (?:ja |no |mai |sempre |també |encara |tot just |ben |gairebé |estat |tornat a |pogut |volgut )?\\p{L}*(?:at|ats|ada|ades|it|its|ida|ides|ut|uts|uda|udes|st|sts|sta|stes|rt|rts|rta|rtes|ès|esos|esa|eses|ert|ert[se]s?|òs|osos|osa|oses|fets?|fet[ae]s?|trets?|tret[ae]s?|pres|dits?|dit[ae]s?|duts?|haguts?|cab[ui]ts?|crescuts?)(?!\\p{L}))"), forma: 'hi ha', regla: 'concordanca-genere-nombre', ca: '«Hi ha» és impersonal i no concorda: «hi ha molts casos», no «hi han».', es: '«Hi ha» es impersonal y no concuerda: «hi ha molts casos».' },
  { re: w("hi havien(?! (?:ja |no |mai |sempre |també |encara |tot just |ben |gairebé |estat |tornat a |pogut |volgut )?\\p{L}*(?:at|ats|ada|ades|it|its|ida|ides|ut|uts|uda|udes|st|sts|sta|stes|rt|rts|rta|rtes|ès|esos|esa|eses|ert|ert[se]s?|òs|osos|osa|oses|fets?|fet[ae]s?|trets?|tret[ae]s?|pres|dits?|dit[ae]s?|duts?|haguts?|cab[ui]ts?|crescuts?)(?!\\p{L}))"), forma: 'hi havia', regla: 'concordanca-genere-nombre', ca: '«Hi havia» és impersonal: no es posa en plural.', es: '«Hi havia» es impersonal: no se pone en plural.' },
  { re: w("la calor|el calor"), forma: 'la calor', regla: 'concordanca-genere-nombre', ca: '', es: '', segur: false },
  { re: w("el costum|la costum"), forma: 'el costum', regla: 'concordanca-genere-nombre', ca: '', es: '', segur: false },
  { re: w("la senyal"), forma: 'el senyal', regla: 'concordanca-genere-nombre', ca: '«Senyal» és masculí en català: «el senyal».', es: '«Senyal» es masculino en catalán: «el senyal».' },
  { re: w("la compte"), forma: 'el compte', regla: 'concordanca-genere-nombre', ca: '«Compte» és masculí: «el compte».', es: '«Compte» es masculino: «el compte».' },
  { re: w("el dent|els dents"), forma: 'la dent', regla: 'concordanca-genere-nombre', ca: '«Dent» és femení: «la dent», «les dents».', es: '«Dent» es femenino: «la dent».' },
  { re: w("la anàlisi|el anàlisi"), forma: "l'anàlisi", regla: 'apostrof-article', ca: "Davant de vocal l'article s'apostrofa: «l'anàlisi» (femení).", es: 'Delante de vocal el artículo se apostrofa: «l\'anàlisi».' },
  { re: w("[Dd]e el|[Dd]e els|a el|a els|[Pp]er el|[Pp]er els", 'gu'), forma: (m) => ({ 'de el': 'del', 'de els': 'dels', 'a el': 'al', 'a els': 'als', 'per el': 'pel', 'per els': 'pels' }[m[0].toLowerCase()] ?? m[0]), regla: 'apostrof-article', ca: 'Les contraccions són obligatòries: del, dels, al, als, pel, pels.', es: 'Las contracciones son obligatorias: del, dels, al, als, pel, pels.' },
  { re: w(`l'(?:${INVARIABLES_L})`), forma: (m) => m[0].toLowerCase().replace("l'", 'la '), regla: 'apostrof-article', ca: "L'article femení no s'apostrofa davant de i/u àtones: «la universitat», «la idea», «la història».", es: 'El artículo femenino no se apostrofa delante de i/u átonas: «la universitat», «la idea», «la història».' },
  // Apòstrofs obligatoris. Només amb minúscula darrere (els noms propis i les sigles tenen excepcions) i sense h aspirada ni i/u consonàntiques.
  { re: w("[Ee]l (?!(?:hobb|hall|hack|hard|heav|hipp|hip-|hold|hooli|hot |hàndicap|haima))h?(?:[aeoàèéòóíú]|[iu](?![aeiouàèéòó]))\\p{Ll}+", 'gu'), forma: (m) => `l'${m[0].slice(3)}`, regla: 'apostrof-article', ca: "Davant de vocal, «el» s'apostrofa: «l'home», «l'informe».", es: 'Delante de vocal, «el» se apostrofa: «l\'home», «l\'informe».' },
  { re: w("[Ll]a (?!a(?:normal|simetr|típic|moral|septic|social)|e[fmlnrs]+a(?!\\p{L})|host(?!\\p{L}))(?:h?[aeoàèéòóíú]\\p{Ll}+|(?:illa|única|última|ungla|urna|hora)(?!\\p{L}))", 'gu'), forma: (m) => `l'${m[0].slice(3)}`, regla: 'apostrof-article', ca: "Davant de vocal, «la» s'apostrofa: «l'escola», «l'hora» (menys amb i/u àtones: «la idea»).", es: 'Delante de vocal, «la» se apostrofa: «l\'escola», «l\'hora» (salvo con i/u átonas: «la idea»).' },
  { re: w("[Dd]e (?!els?(?!\\p{L})|e[fmlnrs]+a(?!\\p{L})|(?:hobb|hall|hack|hard|heav|hipp|hip-|hold|hot |hàndicap|haima))h?(?:[aeoàèéòóíú]|[iu](?![aeiouàèéòó]))\\p{Ll}+", 'gu'), forma: (m) => `d'${m[0].slice(3)}`, regla: 'apostrof-article', ca: "La preposició «de» s'apostrofa davant de vocal: «d'aigua», «d'un», «d'història».", es: 'La preposición «de» se apostrofa delante de vocal: «d\'aigua», «d\'un», «d\'història».' },
  { re: w("(?:(?:el fet|la idea|la possibilitat|la sensació|la condició|la conclusió|a mesura|abans|després|des|en (?:el )?cas|a condició|a pesar|malgrat|segura?|convençu(?:t|da)) de|fins a|esperar a|degut a) que"), forma: (m) => (/^degut/i.test(m[0]) ? 'perquè' : m[0].toLowerCase().replace(/ (?:de|a) que$/, ' que')), regla: 'canvi-caiguda-preposicio', ca: 'La preposició cau davant de la conjunció «que»: «el fet que», «abans que», «fins que».', es: 'La preposición cae delante de la conjunción «que»: «el fet que», «abans que», «fins que».' },
  { re: w("desde(?: que)?"), forma: (m) => (/que$/i.test(m[0]) ? 'des que' : 'des de'), regla: 'barbarismes-lexic-1', ca: '«Desde» no és català: «des de» (i «des que» davant d\'un verb).', es: '«Desde» no es catalán: «des de» (y «des que» delante de un verbo).' },
];

/** Text comparable amb les regles: compost (NFC) i amb l'apòstrof recte. `pos[i]` és la posició a l'original de cada caràcter. */
function preparar(text: string): { t: string; pos: number[] | null } {
  const recte = (x: string) => x.replace(/[’‘`´ʼ′]/g, "'").replace(/\u00a0/g, ' ');
  if (text === text.normalize('NFC')) return { t: recte(text), pos: null };
  let t = ''; const pos: number[] = [];
  for (const m of text.matchAll(/[^\u0300-\u036f][\u0300-\u036f]*|[\u0300-\u036f]+/g)) { const c = recte(m[0].normalize('NFC')); for (let k = 0; k < c.length; k++) pos.push(m.index); t += c; }
  pos.push(text.length);
  return { t, pos };
}

/** Nom propi dubtós: paraula amb majúscula que no comença la frase. LanguageTool no coneix tots els cognoms, pobles i empreses, i marcar-los
 *  com a error segur baixava la nota de qui signava la carta. */
export function potSerNomPropi(text: string, offset: number, length: number): boolean {
  if (!/^[\p{Lu}]/u.test(text.slice(offset, offset + length))) return false;
  const abans = text.slice(0, offset).replace(/[\s«"'(¿¡—–-]+$/u, (x) => (x.includes('\n') ? '\n' : ''));
  return abans !== '' && !/[.!?…:\n]$/.test(abans);
}

export function detectar(text: string): ErrorText[] {
  const { t, pos } = preparar(text);
  const res: ErrorText[] = [];
  for (const r of REGLES) {
    if (r.segur === false && !r.ca) continue; // entrades de "no marcar" (formes correctes que s'assemblen a errors)
    r.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = r.re.exec(t))) {
      const forma = typeof r.forma === 'function' ? r.forma(m) : r.forma;
      const inici = pos ? pos[m.index] : m.index, fi = pos ? pos[m.index + m[0].length] : m.index + m[0].length;
      res.push({ offset: inici, length: fi - inici, fragment: text.slice(inici, fi), forma, regla: r.regla, missatge: { ca: r.ca, es: r.es }, segur: r.segur !== false, origen: 'regles' });
      if (!r.re.global || !m[0].length) break;
    }
  }
  return res.sort((a, b) => a.offset - b.offset);
}
