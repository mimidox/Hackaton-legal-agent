// Base de conocimiento normativo de Lulu (RAG local).
// Cada tema tiene palabras clave para la búsqueda, una explicación en lenguaje claro,
// pasos concretos y las normas que la respaldan.
// Los "resumen" son paráfrasis del artículo, no el texto literal: el enlace lleva a la norma completa.
// Normas revisadas en lexivox.org (diciembre 2026). Antes de un uso real deben validarlas abogados.

const L = {
  cpe: { norma: 'Constitución Política del Estado (2009)', url: 'https://www.lexivox.org/norms/BO-CPE-20090207.html' },
  l348: { norma: 'Ley N° 348 · Ley integral para garantizar a las mujeres una vida libre de violencia', url: 'https://www.lexivox.org/norms/BO-L-N348.html' },
  lgt: { norma: 'Ley General del Trabajo', url: 'https://www.lexivox.org/norms/BO-L-19390524.html' },
  ds110: { norma: 'Decreto Supremo N° 110 (1 de mayo de 2009)', url: 'https://www.lexivox.org/norms/BO-DS-N110.html' },
  l603: { norma: 'Ley N° 603 · Código de las Familias y del Proceso Familiar', url: 'https://www.lexivox.org/norms/BO-L-N603.html' },
  l387: { norma: 'Ley N° 387 · Ley del Ejercicio de la Abogacía', url: 'https://www.lexivox.org/norms/BO-L-N387.html' },
  ds100: { norma: 'Decreto Supremo N° 100 (29 de abril de 2009)', url: 'https://www.lexivox.org/norms/BO-DS-N100.html' },
  cc: { norma: 'Código Civil (D.L. N° 12760)', url: 'https://www.lexivox.org/norms/BO-COD-DL12760.html' },
}

const cite = (law, articulo, resumen) => ({ ...L[law], articulo, resumen })

export const knowledgeBase = [
  {
    id: 'citatorio',
    titulo: 'Recibí un citatorio o notificación',
    area: 'civil',
    keywords: ['citatorio', 'citacion', 'notificacion', 'notificaron', 'cedula', 'audiencia', 'juzgado', 'juez', 'demanda', 'demandaron', 'emplazamiento', 'tribunal', 'fiscalia', 'papel', 'llego', 'convocatoria', 'declarar'],
    respuesta:
      'Un citatorio o notificación es un aviso oficial de que existe un proceso o una audiencia en la que debes participar. No lo ignores: la Constitución te garantiza el debido proceso y el derecho a defenderte, pero los plazos corren desde que te notifican.',
    pasos: [
      'Lee quién lo emite (juzgado, fiscalía, policía), la fecha, la hora y el número de caso.',
      'Anota el plazo que indica y no lo dejes pasar.',
      'Busca un abogado antes de la fecha. Si es un proceso penal y no puedes pagar, pide un defensor público gratuito.',
      'Si no hablas bien castellano, tienes derecho a que el proceso sea en tu idioma o a un intérprete.',
    ],
    citas: [
      cite('cpe', 'Art. 115', 'Los jueces deben proteger a toda persona en el ejercicio de sus derechos. El Estado garantiza el debido proceso, la defensa y una justicia pronta, oportuna, gratuita y transparente.'),
      cite('cpe', 'Art. 119 · parágrafo II', 'Toda persona tiene derecho inviolable a la defensa. El Estado da un defensor gratuito a quienes son denunciados o imputados y no tienen recursos.'),
      cite('cpe', 'Art. 120 · parágrafo II', 'Toda persona sometida a proceso debe ser juzgada en su idioma; si hace falta, debe contar con traductor o intérprete.'),
    ],
  },
  {
    id: 'violencia-denuncia',
    titulo: 'Denunciar violencia contra la mujer',
    area: 'violencia',
    keywords: ['violencia', 'denunciar', 'denuncia', 'golpe', 'golpea', 'pega', 'maltrato', 'agresion', 'agresor', 'pareja', 'esposo', 'marido', 'felcv', 'amenaza', 'domestica', 'mujer', 'slim'],
    respuesta:
      'Puedes denunciar tú misma o cualquier persona que conozca el hecho. La denuncia se presenta ante la Policía (FELCV) o el Ministerio Público (Fiscalía). También puedes acudir al SLIM de tu municipio, que te orienta y deriva tu denuncia.',
    pasos: [
      'Si estás en peligro ahora, llama al 110 (Policía).',
      'Acude a la FELCV o a la Fiscalía más cercana. No necesitas abogado para denunciar.',
      'Cuenta qué pasó, cuándo y dónde, y si hay testigos o lesiones.',
      'Pide medidas de protección para ti y tus hijos.',
    ],
    citas: [
      cite('l348', 'Art. 42 · parágrafo I', 'Todo hecho de violencia contra las mujeres puede ser denunciado por la víctima o por cualquier persona que lo conozca, ante la Policía Boliviana o el Ministerio Público.'),
      cite('l348', 'Art. 42 · parágrafo II', 'Para promover la denuncia también intervienen los Servicios Legales Integrales Municipales (SLIM), las Defensorías de la Niñez y Adolescencia, los SIJPLU, el Servicio Plurinacional de Defensa de la Víctima y las autoridades indígena originario campesinas.'),
    ],
  },
  {
    id: 'violencia-tipos',
    titulo: 'Qué se considera violencia',
    area: 'violencia',
    keywords: ['tipos', 'psicologica', 'economica', 'patrimonial', 'insulta', 'insultos', 'humilla', 'controla', 'dinero', 'celos', 'acoso', 'violencia', 'laboral', 'sexual', 'considera'],
    respuesta:
      'La violencia no es solo física. La Ley 348 reconoce, entre otras, la violencia psicológica (insultos, humillaciones, control), la sexual, la económica y patrimonial (quitarte o controlar tu dinero o bienes), la laboral y la violencia en la familia.',
    pasos: [
      'Guarda mensajes, audios o fotos que muestren lo que pasa.',
      'Busca apoyo en el SLIM o en una persona de confianza.',
      'Puedes denunciar aunque no haya golpes.',
    ],
    citas: [
      cite('l348', 'Art. 7', 'Enumera los tipos de violencia contra las mujeres: física, feminicida, psicológica, mediática, simbólica, contra la dignidad, sexual, contra los derechos reproductivos, en servicios de salud, patrimonial y económica, laboral, en el sistema educativo, política, institucional, en la familia, contra la libertad sexual y cualquier otra que dañe su dignidad o derechos.'),
    ],
  },
  {
    id: 'medidas-proteccion',
    titulo: 'Medidas de protección',
    area: 'violencia',
    keywords: ['proteccion', 'medidas', 'alejamiento', 'salir', 'casa', 'domicilio', 'acercarse', 'orden', 'restriccion', 'seguridad', 'protegerme'],
    respuesta:
      'Cuando hay violencia, la autoridad puede dictar medidas de protección, por ejemplo que el agresor salga del domicilio, que no se acerque a ti ni a tus hijos o que no te intimide. Se piden al presentar la denuncia.',
    pasos: [
      'Al denunciar, pide expresamente medidas de protección.',
      'Guarda una copia de la resolución que las dicta.',
      'Si el agresor no las cumple, avisa de inmediato a la Policía.',
    ],
    citas: [
      cite('l348', 'Art. 35', 'Enumera las medidas de protección que puede dictar la autoridad competente, como ordenar la salida del agresor del domicilio y prohibirle acercarse o comunicarse con la víctima. (La Ley N° 1173 incorporó medidas de protección especial al Código de Procedimiento Penal, Art. 389 bis.)'),
    ],
  },
  {
    id: 'despido',
    titulo: 'Me despidieron',
    area: 'laboral',
    keywords: ['despido', 'despidieron', 'despedido', 'echaron', 'botaron', 'trabajo', 'jefe', 'empleador', 'indemnizacion', 'desahucio', 'finiquito', 'beneficios', 'sueldo', 'salario', 'renuncia', 'renuncie', 'liquidacion'],
    respuesta:
      'Si te retiraron por una causa ajena a tu voluntad, tu empleador debe pagarte una indemnización de un mes de sueldo por cada año trabajado (y la parte proporcional si es menos). Tienes derecho a ella si trabajaste más de 90 días continuos, incluso si renunciaste. Además, la Constitución prohíbe el despido injustificado.',
    pasos: [
      'Junta tus boletas de pago, contrato o cualquier prueba de tu trabajo.',
      'Pide tu finiquito por escrito.',
      'Si no te pagan, acude a la Jefatura de Trabajo de tu ciudad (Ministerio de Trabajo).',
      'Si el despido fue injustificado, consulta a un abogado laboral sobre reincorporación.',
    ],
    citas: [
      cite('lgt', 'Art. 13', 'Si el trabajador es retirado por causa ajena a su voluntad, el empleador debe indemnizarlo por tiempo de servicios con un mes de sueldo por cada año de trabajo continuo, independientemente del desahucio.'),
      cite('ds110', 'Art. 1', 'Garantiza el pago de la indemnización por tiempo de servicios a quien cumplió más de 90 días de trabajo continuo, tanto en caso de retiro intempestivo como de renuncia voluntaria.'),
      cite('cpe', 'Art. 49 · parágrafo III', 'El Estado protege la estabilidad laboral. Se prohíbe el despido injustificado y toda forma de acoso laboral.'),
    ],
  },
  {
    id: 'despido-justificado',
    titulo: 'Causas de despido sin indemnización',
    area: 'laboral',
    keywords: ['causa', 'causal', 'justificado', 'falta', 'robo', 'abandono', 'pueden', 'despedir', 'motivo', 'sin', 'indemnizacion'],
    respuesta:
      'La ley fija una lista cerrada de faltas graves que permiten despedir sin desahucio ni indemnización, como el daño intencional a herramientas de trabajo, revelar secretos de la empresa o el robo. Si tu caso no está en esa lista, el despido no es "justificado" solo porque el empleador lo diga.',
    pasos: [
      'Pide por escrito el motivo del despido.',
      'Compáralo con las causales de la ley.',
      'Si no encaja, reclama tus beneficios en la Jefatura de Trabajo.',
    ],
    citas: [
      cite('lgt', 'Art. 16', 'Establece las causales en las que no corresponde desahucio ni indemnización, por ejemplo el perjuicio material causado con intención en los instrumentos de trabajo y la revelación de secretos industriales.'),
    ],
  },
  {
    id: 'asistencia-familiar',
    titulo: 'Pensión de alimentos (asistencia familiar)',
    area: 'familia',
    keywords: ['pension', 'alimentos', 'alimenticia', 'asistencia', 'familiar', 'hijo', 'hijos', 'hija', 'manutencion', 'padre', 'papa', 'mama', 'no', 'paga', 'pasar', 'plata', 'divorcio', 'separacion'],
    respuesta:
      'La asistencia familiar (pensión de alimentos) es un derecho de tus hijos y una obligación de ambos padres. Cubre alimentación, salud, educación, vivienda, vestimenta y recreación. El juez fija el monto según las necesidades de quien la recibe y los ingresos de quien paga; si esa persona gana el salario mínimo o menos, no puede ser menos del 20 % de ese salario.',
    pasos: [
      'Reúne el certificado de nacimiento de tus hijos y pruebas de sus gastos.',
      'Presenta la demanda de asistencia familiar ante un juzgado público de familia.',
      'Puedes pedir asistencia provisional mientras dura el proceso.',
    ],
    citas: [
      cite('l603', 'Art. 109', 'La asistencia familiar es un derecho y una obligación de las familias; comprende alimentación, salud, educación, vivienda, recreación y vestimenta, y se debe hasta la mayoría de edad (o hasta los 25 años si se estudia una formación técnica o profesional).'),
      cite('l603', 'Art. 116', 'La asistencia familiar se fija en proporción a las necesidades de quien la recibe y a los recursos de quien la presta; si el obligado gana el salario mínimo o menos, no puede ser inferior al 20 % de ese salario.'),
    ],
  },
  {
    id: 'defensor-gratuito',
    titulo: 'No tengo dinero para un abogado',
    area: 'penal',
    keywords: ['gratis', 'gratuito', 'dinero', 'pagar', 'plata', 'pobre', 'defensor', 'publico', 'defensa', 'recursos', 'acusan', 'acusado', 'imputado', 'detenido', 'arrestado', 'preso'],
    respuesta:
      'Si te denuncian o imputan por un delito y no tienes recursos, el Estado debe darte un defensor gratuito. Para otros temas (familia, trabajo, violencia) también hay orientación gratuita en los SLIM, las Defensorías y los SIJPLU. En Ama Llulla puedes ver abogados con primera consulta gratis y precios publicados.',
    pasos: [
      'Pide un defensor público desde el primer momento en que la policía o la fiscalía te llamen.',
      'No declares sin un abogado presente.',
      'Revisa en la pestaña "abogados" los que ofrecen primera consulta gratis.',
    ],
    citas: [
      cite('cpe', 'Art. 119 · parágrafo II', 'Toda persona tiene derecho inviolable a la defensa. El Estado proporciona un defensor gratuito a las personas denunciadas o imputadas que no cuentan con recursos económicos.'),
    ],
  },
  {
    id: 'idioma',
    titulo: 'Derecho a mi idioma en un proceso',
    area: 'civil',
    keywords: ['idioma', 'quechua', 'aymara', 'guarani', 'traductor', 'interprete', 'entiendo', 'castellano', 'espanol', 'lengua', 'hablo'],
    respuesta:
      'Tienes derecho a ser juzgado en tu idioma. Si el proceso se lleva en castellano y no lo entiendes bien, deben darte un traductor o intérprete de forma obligatoria.',
    pasos: [
      'Dile al juez o al fiscal, desde el inicio, en qué idioma te sientes cómodo.',
      'Pide que conste por escrito que necesitas intérprete.',
    ],
    citas: [
      cite('cpe', 'Art. 120 · parágrafo II', 'Toda persona sometida a proceso debe ser juzgada en su idioma; excepcionalmente, debe ser asistida de forma obligatoria por traductor o intérprete.'),
    ],
  },
  {
    id: 'abogado-verificado',
    titulo: '¿Cómo sé si un abogado es real?',
    area: null,
    keywords: ['verificar', 'verificado', 'matricula', 'registro', 'real', 'falso', 'trucho', 'confiar', 'estafa', 'abogado', 'titulo', 'rpa', 'habilitado'],
    respuesta:
      'Para ejercer en Bolivia un abogado debe estar registrado y matriculado en el Registro Público de la Abogacía, que depende del Ministerio de Justicia. En Ama Llulla cada perfil muestra su número de matrícula y el resultado de la verificación contra ese registro (en esta demo, el registro es simulado).',
    pasos: [
      'Pide al abogado su número de matrícula.',
      'Revisa en su perfil de Ama Llulla el sello "verificado" y el estado "habilitado".',
      'Desconfía de quien no quiera dar su matrícula o te pida pagos fuera de la plataforma.',
    ],
    citas: [
      cite('l387', 'Art. 12', 'El registro público es la función del Estado que establece un registro de abogadas, abogados y sociedades civiles, con calidad de documento público, para el ejercicio de la abogacía.'),
      cite('l387', 'Art. 13', 'Tras el registro, el Ministerio de Justicia otorga una credencial con un número único de matrícula. El registro y la matriculación están a su cargo.'),
      cite('ds100', 'Art. 3', 'Creó el Registro Público de Abogados a cargo del Ministerio de Justicia (antecedente de la Ley N° 387).'),
    ],
  },
  {
    id: 'contrato',
    titulo: 'Contratos (alquiler, compra, préstamo)',
    area: 'civil',
    keywords: ['contrato', 'firmar', 'firme', 'alquiler', 'anticretico', 'compra', 'venta', 'vendi', 'compre', 'prestamo', 'deuda', 'incumplio', 'cumple', 'acuerdo', 'inquilino', 'dueno', 'casa', 'terreno', 'lote'],
    respuesta:
      'Un contrato es un acuerdo entre dos o más personas que crea, cambia o termina una relación jurídica entre ellas. Lo que firmas tiene fuerza de ley entre las partes, así que léelo con cuidado antes de firmar y guarda una copia.',
    pasos: [
      'Lee todo el contrato y pide que te expliquen cualquier cláusula que no entiendas.',
      'Para inmuebles (casa, terreno, anticrético) es recomendable hacerlo ante notario y registrarlo en Derechos Reales.',
      'Si la otra parte no cumple, guarda pruebas y consulta a un abogado civil.',
    ],
    citas: [
      cite('cc', 'Art. 450', 'Hay contrato cuando dos o más personas se ponen de acuerdo para constituir, modificar o extinguir entre sí una relación jurídica.'),
      cite('cc', 'Art. 519', 'El contrato tiene fuerza de ley entre las partes contratantes y solo puede disolverse por consentimiento mutuo o por las causas que la ley autoriza.'),
    ],
  },
  {
    id: 'privacidad',
    titulo: 'Mis datos y mi privacidad',
    area: null,
    keywords: ['datos', 'privacidad', 'guardan', 'guardar', 'informacion', 'personal', 'intimidad', 'borrar', 'conversacion', 'seguro', 'imagen'],
    respuesta:
      'Tu privacidad es un derecho constitucional. En Ama Llulla las conversaciones con Lulu no se guardan: viven solo en la pantalla y se borran al salir o al tocar "borrar conversación". Si alguien usa o publica tus datos indebidamente, existe la Acción de Protección de Privacidad.',
    pasos: [
      'No compartas tu número de carnet ni datos bancarios en el chat.',
      'Usa el botón "borrar conversación" cuando termines.',
    ],
    citas: [
      cite('cpe', 'Art. 21 · numeral 2', 'Reconoce el derecho a la privacidad, intimidad, honra, honor, propia imagen y dignidad.'),
      cite('cpe', 'Art. 130 · parágrafo I', 'Quien sea impedido de conocer, objetar, corregir o eliminar sus datos en archivos públicos o privados, o vea afectada su intimidad, imagen u honra, puede interponer la Acción de Protección de Privacidad.'),
    ],
  },
]

// Información de la plataforma (no es una norma: Lulu lo dice explícitamente).
export const platformTopics = [
  {
    id: 'precio',
    titulo: 'Cuánto cuesta un abogado',
    area: null,
    keywords: ['cuanto', 'cuesta', 'precio', 'precios', 'costo', 'cobra', 'tarifa', 'honorarios', 'caro', 'barato'],
    respuesta:
      'En Ama Llulla cada abogado publica un precio fijo por sesión, visible para todos y sin costos ocultos. Puedes filtrar por precio máximo y por especialidad en la pestaña "abogados". Varios ofrecen la primera consulta gratis.',
    pasos: ['Abre "abogados" y usa el filtro de precio máximo.', 'Compara perfiles antes de agendar.'],
  },
]

// ---------------------------------------------------------------------------
// TRADUCCIONES (fase 6). Solo se AGREGAN campos: el contenido en español, los
// artículos, los enlaces y los nombres de las leyes de arriba no cambian.
// Cada tema recibe i18n: { en, qu, ay } con titulo, respuesta, pasos y keywords,
// y cada cita recibe resumen_i18n: { en, qu, ay } (en el mismo orden que citas).
// Las palabras clave en quechua y aymara son raíces: Lulu las busca también como
// comienzo de palabra (maqa → maqawan, maqasqanmanta).
// Las traducciones al quechua y aymara son PRELIMINARES (ver traducciones.csv).
// ---------------------------------------------------------------------------

const translations = {
  citatorio: {
    en: {
      titulo: `I received a summons or notice`,
      respuesta: `A summons or notice is an official notice that there is a case or a hearing you must take part in. Do not ignore it: the Constitution guarantees you due process and the right to defend yourself, but deadlines start running from the moment you are notified.`,
      pasos: [
        `Read who issued it (court, prosecutor's office, police), the date, the time and the case number.`,
        `Write down the deadline it gives and do not let it pass.`,
        `Find a lawyer before the date. If it is a criminal case and you cannot pay, ask for a free public defender.`,
        `If you do not speak Spanish well, you have the right to have the case in your language or to an interpreter.`,
      ],
      keywords: ['summons', 'summoned', 'subpoena', 'notice', 'notified', 'notification', 'hearing', 'court', 'judge', 'lawsuit', 'sued', 'prosecutor', 'appear', 'testify'],
      citas: [
        `Judges must protect every person in the exercise of their rights. The State guarantees due process, the right to a defense and justice that is prompt, timely, free and transparent.`,
        `Every person has the inviolable right to a defense. The State provides a free defender to those who are reported or charged and have no means.`,
        `Every person in a trial must be tried in their own language; if needed, they must have a translator or interpreter.`,
      ],
    },
    qu: {
      titulo: `Citatorio utaq notificación chayamuwan`,
      respuesta: `Citatorio utaq notificaciónqa huk kamachiy willakuymi: huk proceso utaq audiencia kasqanta willan, chaypi kanaykipaq. Ama qunqaychu: Constituciónqa debido proceso nisqata, amachakuy derechotawan qusunki, ichaqa plazokunaqa willasqankumanta pacham purin.`,
      pasos: [
        `Pi apachimusqanta (juzgado, fiscalía, policía), p'unchawta, horata, caso yupaytapas ñawinchay.`,
        `Willasqan plazota qillqay, ama pasachiychu.`,
        `Chay p'unchaw manaraq chayamuchkaspa huk abogadota maskay. Proceso penal kaspa, mana pagayta atispaqa, mana qullqiyuq defensor públicota mañakuy.`,
        `Kastilla simita mana allinta rimaspaqa, procesoqa simiykipi kananpaq utaq intérprete kananpaq derechoyki kan.`,
      ],
      keywords: ['citatorio', 'waqya', 'juez', 'audiencia', 'notifica', 'fiscal'],
      citas: [
        `Juezkunaqa llapa runata derechonkunapi amachananku tiyan. Estadoqa debido procesota, amachakuyta, usqhaylla, mana qullqiyuq, sut'i justiciatapas qun.`,
        `Sapa runaqa amachakuypaq derechoyuq. Mana qullqiyuq denunciasqa utaq imputasqa runakunaman Estadoqa mana qullqiyuq defensorta qun.`,
        `Proceso nisqapi kaq runaqa simimpi juzgasqa kanan tiyan; necesitaspaqa traductor utaq intérprete kanan tiyan.`,
      ],
    },
    ay: {
      titulo: `Mä citatorio jan ukax notificación katuqta`,
      respuesta: `Citatorio jan ukax notificación ukax mä oficial yatiyawiwa: mä proceso jan ukax audiencia utji, ukan chikanchasiñamawa. Jan armasimti: Constituciónax debido proceso, arxatasiñ derecho churi, ukampis plazonakax yatiyapxtam uka urut qalltiwa.`,
      pasos: [
        `Khitis apayani (juzgado, fiscalía, policía), uru, hora, caso jakhu liyt'am.`,
        `Uka plazo qillqt'am, jan pasayamti.`,
        `Uka urux janïr purinkipana mä abogado thaqam. Proceso penal ukhamächi, jan payllañ atkasax inaki defensor público mayim.`,
        `Kastilla aru jan walik arskasax, procesox arumarjam lurasiñapataki jan ukax intérprete utjañapatak derechomawa.`,
      ],
      keywords: ['citatorio', 'jawsa', 'juez', 'audiencia', 'notifica', 'fiscal'],
      citas: [
        `Juezanakax taqi jaqir derechonakapan jark'aqañapawa. Estadox debido proceso, arxatasiña, jank'aki, inaki, qhana justicia churi.`,
        `Taqi jaqiw arxatasiñ derechoni. Jan qullqini denunciat jan ukax imputat jaqinakarux Estadox inaki defensor churi.`,
        `Procesonkir jaqix arupan juzgatäñapawa; wakisispa ukhax traductor jan ukax intérprete utjañapawa.`,
      ],
    },
  },

  'violencia-denuncia': {
    en: {
      titulo: `Reporting violence against women`,
      respuesta: `You can report it yourself, or anyone who knows about it can. The report is filed with the Police (FELCV) or the Public Prosecutor's Office (Fiscalía). You can also go to the SLIM in your municipality, which guides you and forwards your report.`,
      pasos: [
        `If you are in danger right now, call 110 (Police).`,
        `Go to the nearest FELCV or Prosecutor's Office. You do not need a lawyer to report.`,
        `Tell what happened, when and where, and whether there are witnesses or injuries.`,
        `Ask for protection measures for you and your children.`,
      ],
      keywords: ['violence', 'violent', 'report', 'hit', 'hits', 'hitting', 'beat', 'beats', 'beating', 'abuse', 'abuser', 'partner', 'husband', 'boyfriend', 'wife', 'threat', 'threatens', 'domestic', 'woman', 'felcv', 'slim', 'police'],
      citas: [
        `Any act of violence against women can be reported by the victim or by anyone who knows about it, to the Bolivian Police or the Public Prosecutor's Office.`,
        `The Municipal Comprehensive Legal Services (SLIM), the Child and Adolescent Ombudsman offices, the SIJPLU, the Plurinational Victim Defense Service and indigenous authorities also take part in filing the report.`,
      ],
    },
    qu: {
      titulo: `Warmikunata maqasqankumanta willakuy`,
      respuesta: `Qam kikiyki utaq chayta yachaq mayqin runapas willakuyta atin. Denunciaqa Policíaman (FELCV) utaq Ministerio Públicoman (Fiscalía) apakun. Municipioykipi SLIM-mampas riyta atinki, chaypi yanapasunki, denunciaykitataq apachin.`,
      pasos: [
        `Kunan peligropi kaspaqa 110 (Policía) yupayman waqyay.`,
        `Aswan qayllapi kaq FELCV-man utaq Fiscalíaman riy. Willakunaykipaqqa mana abogadota necesitankichu.`,
        `Ima pasasqanta, hayk'aq, maypipas willay, testigokuna utaq k'irikuna kasqantapas.`,
        `Qampaq wawaykikunapaqpas amachana medidakunata mañakuy.`,
      ],
      keywords: ['maqa', 'qusa', 'willaku', 'warmi', 'manchachi', 'felcv', 'slim', 'policia'],
      citas: [
        `Warmikunata maqasqankumantaqa ñak'arichisqa warmi utaq yachaq mayqin runapas Policía Bolivianaman utaq Ministerio Públicoman willakuyta atin.`,
        `Denunciapaqqa SLIM nisqakuna, Defensorías de la Niñez y Adolescencia, SIJPLU, Servicio Plurinacional de Defensa de la Víctima, autoridades indígena originario campesinas nisqakunapas yanapanku.`,
      ],
    },
    ay: {
      titulo: `Warminakar nuwatanakat yatiyaña`,
      respuesta: `Juma pachpaw yatiyasma, jan ukax uk yatki uka kawkir jaqis yatiyaspawa. Denunciax Policíaru (FELCV) jan ukax Ministerio Públicoru (Fiscalía) apasi. Municipiomankir SLIM ukarus sarasmawa, ukanx yanapt'apxtam, denunciamsa apayapxi.`,
      pasos: [
        `Jichhapach peligron jikxataschixa, 110 (Policía) jakhur jawst'am.`,
        `Jak'ankir FELCV jan ukax Fiscalía ukar saram. Yatiyañatakix janiw abogado munaskiti.`,
        `Kunas pasawayi, kunapachasa, kawkinsa yatiyam, testigonaka jan ukax usuchjatanak utjipan ukasa.`,
        `Jumataki wawanakamatakis jark'aqañ medidanak mayim.`,
      ],
      keywords: ['nuwa', 'jawqa', 'chacha', 'warmi', 'felcv', 'slim', 'policia', 'yatiyana'],
      citas: [
        `Warminakar nuwatanakat usuchjat warmisa, jan ukax uk yatki uka kawkir jaqisa Policía Boliviana jan ukax Ministerio Público ukar yatiyaspawa.`,
        `Denunciatakix SLIM, Defensorías de la Niñez y Adolescencia, SIJPLU, Servicio Plurinacional de Defensa de la Víctima, autoridades indígena originario campesinas ukanakas yanapt'apxi.`,
      ],
    },
  },

  'violencia-tipos': {
    en: {
      titulo: `What counts as violence`,
      respuesta: `Violence is not only physical. Law 348 recognizes, among others, psychological violence (insults, humiliation, control), sexual violence, economic and property violence (taking or controlling your money or belongings), workplace violence and violence in the family.`,
      pasos: [
        `Keep messages, audio recordings or photos that show what is happening.`,
        `Look for support at the SLIM or from someone you trust.`,
        `You can report it even if there are no blows.`,
      ],
      keywords: ['types', 'kinds', 'violence', 'psychological', 'emotional', 'economic', 'insult', 'insults', 'humiliate', 'humiliates', 'controls', 'controlling', 'jealous', 'jealousy', 'harassment', 'sexual', 'counts'],
      citas: [
        `It lists the types of violence against women: physical, femicidal, psychological, media, symbolic, against dignity, sexual, against reproductive rights, in health services, property and economic, workplace, in the education system, political, institutional, in the family, against sexual freedom and any other that harms their dignity or rights.`,
      ],
    },
    qu: {
      titulo: `Imataq maqanakuy nisqa`,
      respuesta: `Maqanakuyqa mana cuerpollapichu. Ley 348-qa, wakinkunapiwan, psicológica maqanakuyta (k'amiykuna, pisichaykuna, kamachiykuna), sexual nisqata, qullqimanta kapuykunamantapas (qullqiykita utaq kapuyniykikunata qichusunki utaq kamachin), llamk'aypi, ayllupi maqanakuytapas riqsin.`,
      pasos: [
        `Ima pasasqanta rikuchiq mensajekunata, audiokunata utaq fotokunata waqaychay.`,
        `SLIM-pi utaq confianzayki runapi yanapayta maskay.`,
        `Mana maqasqa kaspapas willakuyta atinki.`,
      ],
      keywords: ['laya', 'kami', 'pisicha', 'qichu', 'sexual', 'celos', 'psicologic', 'maqanakuy'],
      citas: [
        `Warmikunata maqanakuypa layankunata yupan: cuerpopi, feminicida, psicológica, mediática, simbólica, dignidad contra, sexual, derechos reproductivos contra, salud servicios ukhupi, kapuykunamanta qullqimantapas, llamk'aypi, yachaywasipi, política, institucional, ayllupi, libertad sexual contra, dignidadninta utaq derechonkunata k'irichiq wakinkunapas.`,
      ],
    },
    ay: {
      titulo: `Kunas nuwasiñaxa`,
      respuesta: `Nuwasiñax janiw janchinakikiti. Ley 348 ukax, yaqhanakampi, psicológica nuwasiña (tuqiñanaka, jisk'achañanaka, apnaqañanaka), sexual, qullqit yänakatsa (qullqim jan ukax yänakam aparapxtam jan ukax apnaqapxi), irnaqawin, familian nuwasiñ uñt'i.`,
      pasos: [
        `Kunas paski uk uñacht'ayir mensajenaka, audionaka jan ukax fotonak imam.`,
        `SLIM ukan jan ukax confianzama jaqin yanapa thaqam.`,
        `Jan nuwatäkasas yatiyasmawa.`,
      ],
      keywords: ['kasta', 'tuqi', 'jiskacha', 'sexual', 'celos', 'psicologic', 'nuwasina'],
      citas: [
        `Warminakar nuwasiñan kastanakap jakhu: janchin, feminicida, psicológica, mediática, simbólica, dignidad contra, sexual, derechos reproductivos contra, salud servicionakan, yänakat qullqitsa, irnaqawin, yatiqañ utan, política, institucional, familian, libertad sexual contra, yaqha kawkirinakas dignidadapa jan ukax derechonakap usuchjki ukanaka.`,
      ],
    },
  },

  'medidas-proteccion': {
    en: {
      titulo: `Protection measures`,
      respuesta: `When there is violence, the authority can order protection measures, for example that the aggressor leave the home, not come near you or your children, or not intimidate you. You ask for them when you file the report.`,
      pasos: [
        `When you report, expressly ask for protection measures.`,
        `Keep a copy of the resolution that orders them.`,
        `If the aggressor does not comply, tell the Police immediately.`,
      ],
      keywords: ['protection', 'protect', 'restraining', 'order', 'away', 'leave', 'home', 'house', 'safety', 'safe', 'approach', 'measures'],
      citas: [
        `It lists the protection measures the competent authority can order, such as ordering the aggressor to leave the home and forbidding them to approach or contact the victim. (Law No. 1173 added special protection measures to the Code of Criminal Procedure, Art. 389 bis.)`,
      ],
    },
    qu: {
      titulo: `Amachana medidakuna`,
      respuesta: `Maqanakuy kaptinqa, autoridadqa amachana medidakunata churayta atin, kayhina: maqaq runa wasimanta lluqsinanta, mana qampa wawaykikunapa qayllaykiman chayamunanta, mana manchachisunanta. Denunciata churaspa mañakunku.`,
      pasos: [
        `Willakuspaqa amachana medidakunata sut'ita mañakuy.`,
        `Chay medidakunata churaq resoluciónpa copianta waqaychay.`,
        `Maqaq runa mana kasukuptinqa, usqhaylla Policíaman willay.`,
      ],
      keywords: ['amachay', 'amachana', 'medida', 'karunchay', 'harka', 'wasimanta'],
      citas: [
        `Autoridadpa churanan amachana medidakunata yupan, kayhina: maqaqta wasimanta lluqsichiy, ñak'arichisqa runaman qayllanantapas rimapayanantapas hark'ay. (Ley N° 1173-qa Código de Procedimiento Penal nisqaman amachana especial medidakunata yapan, Art. 389 bis.)`,
      ],
    },
    ay: {
      titulo: `Jark'aqañ medidanaka`,
      respuesta: `Nuwasiña utjkipanxa, autoridadax jark'aqañ medidanak uchaspawa, akhama: nuwiri jaqix utat mistuñapa, jumar wawanakamarus jan jak'achasiñapa, jan axsarayañapa. Denuncia uchkasaw mayisi.`,
      pasos: [
        `Yatiyasax jark'aqañ medidanak qhanpach mayim.`,
        `Uka medidanak uchki uka resoluciónan copiap imam.`,
        `Nuwiri jaqix jan phuqkchixa, jank'akiw Policíar yatiyam.`,
      ],
      keywords: ['jarkaqa', 'medida', 'jithiq', 'utata'],
      citas: [
        `Autoridadan uchañap jark'aqañ medidanak jakhu, akhama: nuwirir utat mistuyaña, usuchjat jaqir jak'achasiñapsa arsuñapsa jark'aña. (Ley N° 1173 ukax Código de Procedimiento Penal ukar jark'aqañ especial medidanak yapxati, Art. 389 bis.)`,
      ],
    },
  },

  despido: {
    en: {
      titulo: `I was fired`,
      respuesta: `If you were let go for a reason beyond your control, your employer must pay you compensation of one month's salary for each year worked (and the proportional part if it is less). You are entitled to it if you worked more than 90 continuous days, even if you resigned. In addition, the Constitution prohibits unjustified dismissal.`,
      pasos: [
        `Gather your pay slips, contract or any proof of your work.`,
        `Ask for your final settlement (finiquito) in writing.`,
        `If they do not pay you, go to the Labor Office in your city (Ministry of Labor).`,
        `If the dismissal was unjustified, ask a labor lawyer about reinstatement.`,
      ],
      keywords: ['fired', 'fire', 'dismissed', 'dismissal', 'laid', 'layoff', 'job', 'boss', 'employer', 'severance', 'compensation', 'salary', 'wage', 'wages', 'resign', 'resigned', 'quit', 'settlement', 'benefits', 'owed'],
      citas: [
        `If the worker is let go for a reason beyond their control, the employer must compensate them for length of service with one month's salary for each year of continuous work, regardless of the notice period.`,
        `It guarantees payment of the length-of-service compensation to anyone who has worked more than 90 continuous days, both in case of sudden dismissal and voluntary resignation.`,
        `The State protects job stability. Unjustified dismissal and all forms of workplace harassment are prohibited.`,
      ],
    },
    qu: {
      titulo: `Llamk'aymanta qarquwanku`,
      respuesta: `Mana munasqaykimanta llamk'aymanta qarqusunku chayqa, patronniyki indemnización nisqata pagasunan tiyan: sapa wata llamk'asqaykimanta huk killa sueldota (aswan pisi kaptinqa, chaymanta parte nisqata). 90 p'unchawmanta aswan mana samaspa llamk'aspaqa chayta chaskinaykipaq derechoyki kan, renunciaspapas. Chaymantapas, Constituciónqa mana chiqan qarquyta hark'an.`,
      pasos: [
        `Boletas de pago nisqaykita, contratoykita utaq llamk'asqaykimanta pruebakunata huñuy.`,
        `Finiquitoykita qillqapi mañakuy.`,
        `Mana pagasuptinkuqa llaqtaykipi Jefatura de Trabajoman (Ministerio de Trabajo) riy.`,
        `Mana chiqan qarqusqa kaspaqa, kutichinankumanta huk abogado laboralta tapuy.`,
      ],
      keywords: ['qarqu', 'llamka', 'patron', 'sueldo', 'indemniza', 'finiquito', 'jornal'],
      citas: [
        `Llamk'aqta mana munasqanmanta qarqunku chayqa, patronqa sapa wata mana samaspa llamk'asqanmanta huk killa sueldowan indemnizanan tiyan, desahucio nisqamanta hawa.`,
        `90 p'unchawmanta aswan mana samaspa llamk'aqman indemnización pagayta seguran, qunqaylla qarqusqa kaptinpas, kikin munaspa renunciaptinpas.`,
        `Estadoqa llamk'aypi takyayta amachan. Mana chiqan qarquyqa, llamk'aypi acosoqa hark'asqa kanku.`,
      ],
    },
    ay: {
      titulo: `Irnaqawit jaqsupxitu`,
      respuesta: `Jan munatamat irnaqawit jaqsupxtam ukhaxa, patronamax indemnización payllañapawa: sapa mara irnaqatamat mä phaxsi sueldo (juk'amp juk'a ukhaxa, ukat parte). 90 urut juk'amp jan samarasa irnaqasax uk katuqañ derechomawa, renunciasas. Ukat juk'ampixa, Constituciónax jan chiqap jaqsuñ jark'i.`,
      pasos: [
        `Boletas de pago, contrato jan ukax irnaqatamat pruebanak tantacht'am.`,
        `Finiquitom qillqatan mayim.`,
        `Jan payllapxtam ukhaxa, markaman Jefatura de Trabajo (Ministerio de Trabajo) ukar saram.`,
        `Jan chiqap jaqsutächi ukhaxa, mä abogado laboralar kutt'ayañat jiskt'am.`,
      ],
      keywords: ['jaqsu', 'irnaqa', 'patron', 'sueldo', 'indemniza', 'finiquito'],
      citas: [
        `Irnaqirix jan munatapat jaqsutächi ukhaxa, patronax sapa mara jan samarasa irnaqatapat mä phaxsi sueldompi indemnizañapawa, desahucio ukat sipansa.`,
        `90 urut juk'amp jan samarasa irnaqir jaqir indemnización payllaña chiqanchi, jank'ak jaqsutächi, jan ukax munasaw renunciächi ukhasa.`,
        `Estadox irnaqawin takt'ata jark'aqi. Jan chiqap jaqsuña, irnaqawin acoso ukanakax jark'atawa.`,
      ],
    },
  },

  'despido-justificado': {
    en: {
      titulo: `Grounds for dismissal without compensation`,
      respuesta: `The law sets a closed list of serious offenses that allow dismissal without notice or compensation, such as intentional damage to work tools, revealing company secrets or theft. If your case is not on that list, the dismissal is not "justified" just because the employer says so.`,
      pasos: [
        `Ask in writing for the reason for the dismissal.`,
        `Compare it with the grounds set by law.`,
        `If it does not fit, claim your benefits at the Labor Office.`,
      ],
      keywords: ['grounds', 'cause', 'justified', 'justify', 'reason', 'misconduct', 'theft', 'stealing', 'abandonment', 'allowed', 'fault'],
      citas: [
        `It sets the grounds on which no notice or compensation is due, for example material damage intentionally caused to work instruments and the disclosure of industrial secrets.`,
      ],
    },
    qu: {
      titulo: `Mana indemnizaciónniyuq qarquna causakuna`,
      respuesta: `Kamachiyqa sinchi huchakunata huk sut'i listapi churan, chaykunawanqa desahucio, indemnización nisqakuna mana pagaspa qarquyta atinku, kayhina: llamk'ana herramientakunata munaspa p'akiy, empresapa pakasqa yachayninkunata willay utaq suway. Casoyki chay listapi mana kaptinqa, qarquyqa mana "chiqanchu" patron chayta nisqanrayku.`,
      pasos: [
        `Imarayku qarqusunkuta qillqapi mañakuy.`,
        `Kamachiypa causankunawan tupachiy.`,
        `Mana tupaptinqa, Jefatura de Trabajopi beneficiosniykita mañakuy.`,
      ],
      keywords: ['hucha', 'suwa', 'causa', 'justifica'],
      citas: [
        `Desahucio, indemnización mana pagakunan causakunata churan, kayhina: llamk'ana instrumentokunata munaspa p'akiy, industria pakasqa yachaykunata willay.`,
      ],
    },
    ay: {
      titulo: `Jan indemnizaciónan jaqsuñ causanaka`,
      respuesta: `Kamachix jach'a juchanak mä qhana listan uchi, ukanakampixa desahucio, indemnización jan payllasa jaqsuñ atisi, akhama: irnaqañ herramientanak munasa p'akiña, empresan imantat yatiwinakap yatiyaña jan ukax lunthataña. Casomax uka listan jan utjchixa, jaqsuñax janiw "chiqapäkiti" patronax ukham siwayi ukatakixa.`,
      pasos: [
        `Kunatsa jaqsupxtam uk qillqatan mayim.`,
        `Kamachin causanakapampi kikipt'ayam.`,
        `Jan kikipächixa, Jefatura de Trabajo ukan beneficionakam mayim.`,
      ],
      keywords: ['jucha', 'lunthat', 'causa', 'justifica'],
      citas: [
        `Desahucio, indemnización jan payllañ causanak uchi, akhama: irnaqañ instrumentonak munasa p'akiña, industrian imantat yatiwinakap yatiyaña.`,
      ],
    },
  },

  'asistencia-familiar': {
    en: {
      titulo: `Child support (family assistance)`,
      respuesta: `Family assistance (child support) is a right of your children and an obligation of both parents. It covers food, health, education, housing, clothing and recreation. The judge sets the amount according to the needs of the person receiving it and the income of the person paying; if that person earns the minimum wage or less, it cannot be less than 20% of that wage.`,
      pasos: [
        `Gather your children's birth certificates and proof of their expenses.`,
        `File the family assistance claim at a public family court.`,
        `You can ask for provisional assistance while the case lasts.`,
      ],
      keywords: ['child', 'children', 'kid', 'kids', 'son', 'daughter', 'support', 'alimony', 'maintenance', 'father', 'mother', 'divorce', 'separation', 'food'],
      citas: [
        `Family assistance is a right and an obligation of families; it covers food, health, education, housing, recreation and clothing, and is owed until the age of majority (or until age 25 if studying a technical or professional course).`,
        `Family assistance is set in proportion to the needs of the person receiving it and the resources of the person providing it; if the obligated person earns the minimum wage or less, it cannot be less than 20% of that wage.`,
      ],
    },
    qu: {
      titulo: `Mikhuna qullqi (asistencia familiar)`,
      respuesta: `Asistencia familiar (mikhuna qullqi) wawaykikunaq derechonmi, iskaynin tayta mamaq ruwanantaq. Mikhunata, qhaliyta, yachaqayta, wasita, p'achata, pukllaytapas hunt'an. Juezmi hayk'a kananta churan, chaskiq runaq necesitasqanman, pagaq runaq qullqi tarisqanmanpas hina; chay runa salario mínimo nisqata utaq aswan pisita tarispaqa, chay salariopa 20 % nisqanmanta mana pisi kanmanchu.`,
      pasos: [
        `Wawaykikunaq nacimiento certificadonkunata, gastonkunamanta pruebakunatapas huñuy.`,
        `Asistencia familiar demandata juzgado público de familia nisqaman churay.`,
        `Proceso unaykama asistencia provisional nisqata mañakuyta atinki.`,
      ],
      keywords: ['wawa', 'tayta', 'mikhuna', 'paga', 'pension', 'divorcio'],
      citas: [
        `Asistencia familiarqa ayllukunaq derechon, ruwanantaq; mikhunata, qhaliyta, yachaqayta, wasita, pukllayta, p'achatapas hunt'an, mayoría de edadkama qukun (utaq 25 watakama, técnica utaq profesional yachaqaypi kaspa).`,
        `Asistencia familiarqa chaskiq runaq necesitasqanman, quq runaq kapuyninmanpas hina churakun; obligado runa salario mínimo utaq aswan pisita tarispaqa, chay salariopa 20 % nisqanmanta mana pisi kanmanchu.`,
      ],
    },
    ay: {
      titulo: `Manq'a qullqi (asistencia familiar)`,
      respuesta: `Asistencia familiar (manq'a qullqi) wawanakaman derechopawa, paypacha awki taykan luratapawa. Manq'a, qulla, yatiqaña, uta, isi, anatañ phuqhachi. Juezaw qhawqhächi uk uchi, katuqir jaqin munañaparjama, payllir jaqin qullqi jikxatataparjamasa; uka jaqix salario mínimo jan ukax juk'amp juk'a jikxatchixa, uka salarion 20 % uksat jan juk'äñapawa.`,
      pasos: [
        `Wawanakaman nacimiento certificadonakap, gastonakapat pruebanaksa tantacht'am.`,
        `Asistencia familiar demanda juzgado público de familia ukar uchtam.`,
        `Proceso pachpanxa asistencia provisional mayismawa.`,
      ],
      keywords: ['wawa', 'awki', 'manqa', 'payll', 'pension', 'divorcio'],
      citas: [
        `Asistencia familiarax familianakan derechopawa, luratapawa; manq'a, qulla, yatiqaña, uta, anataña, isi phuqhachi, mayoría de edad kama churasi (jan ukax 25 mara kama, técnica jan ukax profesional yatiqkchi ukhaxa).`,
        `Asistencia familiarax katuqir jaqin munañaparjama, churir jaqin utjataparjamaw uchasi; obligado jaqix salario mínimo jan ukax juk'amp juk'a jikxatchixa, uka salarion 20 % uksat jan juk'äñapawa.`,
      ],
    },
  },

  'defensor-gratuito': {
    en: {
      titulo: `I have no money for a lawyer`,
      respuesta: `If you are reported or charged with a crime and have no means, the State must give you a free defender. For other matters (family, work, violence) there is also free guidance at the SLIM, the Defensorías and the SIJPLU. On Ama Llulla you can see lawyers with a free first consultation and published prices.`,
      pasos: [
        `Ask for a public defender from the first moment the police or prosecutor call you.`,
        `Do not make a statement without a lawyer present.`,
        `Check the "lawyers" tab for those that offer a free first consultation.`,
      ],
      keywords: ['free', 'money', 'afford', 'pay', 'poor', 'defender', 'public', 'defense', 'arrested', 'detained', 'accused', 'charged', 'jail', 'prison'],
      citas: [
        `Every person has the inviolable right to a defense. The State provides a free defender to people who are reported or charged and have no financial means.`,
      ],
    },
    qu: {
      titulo: `Abogadopaq mana qullqiy kanchu`,
      respuesta: `Huk juchamanta denunciasunku utaq imputasunku, mana qullqiyki kaptinqa, Estadoqa mana qullqiyuq defensorta qusunan tiyan. Wakin casokunapaq (ayllu, llamk'ay, maqanakuy) SLIM-pi, Defensoríakunapi, SIJPLU-pipas mana qullqiyuq yanapay kan. Ama Llullapi ñawpaq tapuy mana qullqiyuq abogadokunata, chaninkunatapas rikuyta atinki.`,
      pasos: [
        `Policía utaq fiscalía waqyasuptin, qallariymantapacha defensor públicota mañakuy.`,
        `Ama abogadoyki mana kachkaptin declaraychu.`,
        `"abogadokuna" nisqapi ñawpaq tapuy mana qullqiyuq abogadokunata qhaway.`,
      ],
      keywords: ['qullqi', 'wakcha', 'amachaq', 'defensor', 'preso', 'carcel', 'hapi', 'wichqa'],
      citas: [
        `Sapa runaqa amachakuypaq derechoyuq. Mana qullqiyuq denunciasqa utaq imputasqa runakunaman Estadoqa mana qullqiyuq defensorta qun.`,
      ],
    },
    ay: {
      titulo: `Abogadotakix janiw qullqijax utjkiti`,
      respuesta: `Mä juchat denunciapxtam jan ukax imputapxtam, jan qullqinïkasmaxa, Estadox inaki defensor churañapawa. Yaqha casonakatakixa (familia, irnaqawi, nuwasiña) SLIM, Defensorías, SIJPLU ukanakan inaki yanapa utji. Ama Llullanxa nayrir jiskt'äwi inaki abogadonaka, chaninakapsa uñjasmawa.`,
      pasos: [
        `Policía jan ukax fiscalía jawsapxtam ukhatpacha mä defensor público mayim.`,
        `Abogadoma jan utjkipan jan declaramti.`,
        `"abogadonaka" ukan nayrir jiskt'äwi inaki abogadonak uñjam.`,
      ],
      keywords: ['qullqi', 'pisin', 'arxat', 'defensor', 'preso', 'carcel', 'katunta'],
      citas: [
        `Taqi jaqiw arxatasiñ derechoni. Jan qullqini denunciat jan ukax imputat jaqinakarux Estadox inaki defensor churi.`,
      ],
    },
  },

  idioma: {
    en: {
      titulo: `My right to my language in a case`,
      respuesta: `You have the right to be tried in your language. If the case is conducted in Spanish and you do not understand it well, they must give you a translator or interpreter; this is mandatory.`,
      pasos: [
        `Tell the judge or prosecutor, from the start, which language you are comfortable in.`,
        `Ask for it to be recorded in writing that you need an interpreter.`,
      ],
      keywords: ['language', 'translator', 'translation', 'interpreter', 'understand', 'spanish', 'quechua', 'aymara', 'guarani', 'speak'],
      citas: [
        `Every person in a trial must be tried in their own language; exceptionally, they must be assisted by a translator or interpreter, which is mandatory.`,
      ],
    },
    qu: {
      titulo: `Proceso nisqapi simiypi kanaypaq derecho`,
      respuesta: `Simiykipi juzgasqa kanaykipaq derechoyki kan. Procesoqa kastilla simipi kaspa mana allinta entiendespaqa, traductorta utaq intérpreteta qusunanku tiyan.`,
      pasos: [
        `Qallariymantapacha juezman utaq fiscalman ima simipi allin kasqaykita niy.`,
        `Intérprete necesitasqaykita qillqapi churanankuta mañakuy.`,
      ],
      keywords: ['simi', 'runasimi', 'aymara', 'tikray', 'traductor', 'interprete', 'kastilla', 'entiendi'],
      citas: [
        `Proceso nisqapi kaq runaqa simimpi juzgasqa kanan tiyan; mana atikuptinqa, traductorwan utaq intérpretewan yanapasqa kanan tiyan.`,
      ],
    },
    ay: {
      titulo: `Procesonxa arujan utjañ derecho`,
      respuesta: `Arumanw juzgatäñ derechomaxa. Procesox kastilla arun lurasi ukat jan walik amuyktaxa, traductor jan ukax intérprete churapxañamawa.`,
      pasos: [
        `Qalltatpacha juezar jan ukax fiscalar kawkir arun walikïtas uk sam.`,
        `Intérprete munatam qillqatan uchapxañapatak mayim.`,
      ],
      keywords: ['aru', 'arun', 'aruna', 'aymar', 'qhichwa', 'jaqukipa', 'traductor', 'interprete', 'kastilla', 'amuya'],
      citas: [
        `Procesonkir jaqix arupan juzgatäñapawa; jan atiskchixa, traductorampi jan ukax intérpreteampi yanapatäñapawa.`,
      ],
    },
  },

  'abogado-verificado': {
    en: {
      titulo: `How do I know if a lawyer is real?`,
      respuesta: `To practice in Bolivia, a lawyer must be registered and licensed in the Public Lawyers Registry, which reports to the Ministry of Justice. On Ama Llulla each profile shows the license number and the result of the check against that registry (in this demo, the registry is simulated).`,
      pasos: [
        `Ask the lawyer for their license number.`,
        `Check the "verified" seal and the "active" status on their Ama Llulla profile.`,
        `Be wary of anyone who will not give their license number or asks you to pay outside the platform.`,
      ],
      keywords: ['verify', 'verified', 'verification', 'license', 'licence', 'registry', 'registered', 'real', 'fake', 'trust', 'scam', 'fraud', 'lawyer', 'rpa', 'genuine', 'legit'],
      citas: [
        `The public registry is the State function that keeps a register of lawyers and civil law firms, with the status of a public document, for the practice of law.`,
        `After registration, the Ministry of Justice issues a credential with a unique license number. Registration and licensing are its responsibility.`,
        `It created the Public Lawyers Registry under the Ministry of Justice (the forerunner of Law No. 387).`,
      ],
    },
    qu: {
      titulo: `¿Imaynatataq yachasaq abogado cheqaq kasqanta?`,
      respuesta: `Bolivia suyupi llamk'ananpaqqa, abogadoqa Registro Público de la Abogacía nisqapi qillqasqa, matriculasqa kanan tiyan, Ministerio de Justiciamanta. Ama Llullapi sapa perfilmi matrícula yupayninta, chay registrowan chiqanchasqanta rikuchin (kay demopiqa registroqa yanqalla).`,
      pasos: [
        `Abogadota matrícula yupayninta mañakuy.`,
        `Ama Llullapi perfilninpi "chiqanchasqa" sellota, "atiyniyuq" kasqantapas qhaway.`,
        `Ama confiaychu matrículanta mana quyta munaqmanta, plataforma hawapi pagota mañakuqmantapas.`,
      ],
      keywords: ['chiqancha', 'cheqaq', 'yanqa', 'matricula', 'registro', 'rpa', 'engana'],
      citas: [
        `Registro públicoqa Estadoq ruwanan: abogadokunata sociedades civiles nisqakunatapas qillqan, documento público hina, abogacía ruwanapaq.`,
        `Qillqasqa kasqanmanta, Ministerio de Justiciaqa sapa abogadoman huk sapalla matrícula yupayniyuq credencialta qun. Registromanta matriculamantapas paymi kamachin.`,
        `Ministerio de Justiciaq kamachisqan Registro Público de Abogados nisqata ruwarqan (Ley N° 387-pa ñawpaqnin).`,
      ],
    },
    ay: {
      titulo: `¿Kunjamats yatï mä abogadox chiqpachati?`,
      respuesta: `Bolivian irnaqañatakixa, abogadox Registro Público de la Abogacía ukan qillqantata, matriculata utjañapawa, Ministerio de Justicia ukanakiwa. Ama Llullanxa sapa perfilaw matrícula jakhupa, uka registrompi chiqanchataps uñacht'ayi (aka demonxa registrox jan chiqpachawa).`,
      pasos: [
        `Abogadorux matrícula jakhup mayim.`,
        `Ama Llullan perfilapan "chiqanchata" sello, "ch'amani" sataps uñjam.`,
        `Matrícula jan churañ munki jan ukax plataforma anqan payllañ mayki ukat jan atiniskamti.`,
      ],
      keywords: ['chiqancha', 'chiqpach', 'kari', 'matricula', 'registro', 'rpa'],
      citas: [
        `Registro públicox Estadon luratapawa: abogadonaka, sociedades civiles ukanak qillqanti, documento público ukham, abogacía lurañataki.`,
        `Qillqantatat qhipatxa, Ministerio de Justicia ukax sapa abogador mä sapa matrícula jakhuni credencial churi. Registro, matriculación ukanakxa payaw apnaqi.`,
        `Ministerio de Justicia ukan apnaqat Registro Público de Abogados lurawayi (Ley N° 387 ukan nayrapa).`,
      ],
    },
  },

  contrato: {
    en: {
      titulo: `Contracts (rent, purchase, loan)`,
      respuesta: `A contract is an agreement between two or more people that creates, changes or ends a legal relationship between them. What you sign has the force of law between the parties, so read it carefully before signing and keep a copy.`,
      pasos: [
        `Read the whole contract and ask for an explanation of any clause you do not understand.`,
        `For real estate (house, land, anticrético) it is advisable to do it before a notary and register it at Derechos Reales.`,
        `If the other party does not comply, keep evidence and consult a civil lawyer.`,
      ],
      keywords: ['contract', 'sign', 'signed', 'rent', 'rental', 'lease', 'tenant', 'landlord', 'buy', 'bought', 'sell', 'sold', 'purchase', 'loan', 'debt', 'owe', 'agreement', 'land', 'property'],
      citas: [
        `There is a contract when two or more people agree to create, modify or end a legal relationship between them.`,
        `A contract has the force of law between the contracting parties and can only be dissolved by mutual consent or for causes authorized by law.`,
      ],
    },
    qu: {
      titulo: `Contratokuna (alquiler, rantiy, manuy)`,
      respuesta: `Contratoqa iskay utaq aswan runakunaq rimanakuyninmi, chaykunapura huk kamachiy relaciónta paqarichin, t'ikran utaq tukuchin. Firmasqaykiqa partekunapura kamachiy hina kallpayuq, chayrayku manaraq firmaspa allinta ñawinchay, huk copiatataq waqaychay.`,
      pasos: [
        `Llapan contratota ñawinchay, mana entiendesqayki cláusulakunata sut'ichanankuta mañakuy.`,
        `Wasipaq, chakrapaq, anticréticopaq notario ñawpaqpi ruwanaykipaq, Derechos Realespi qillqachinaykipaqpas allinmi.`,
        `Huk parte mana kasukuptinqa, pruebakunata waqaychay, huk abogado civilta tapuy.`,
      ],
      keywords: ['contrato', 'rimanaku', 'ranti', 'manu', 'firma', 'alquiler', 'anticretico', 'chakra'],
      citas: [
        `Iskay utaq aswan runakuna rimanakunku chaypura huk kamachiy relaciónta paqarichinankupaq, t'ikranankupaq utaq tukuchinankupaq, chaypim contrato kan.`,
        `Contratoqa contratante partekunapura kamachiy hina kallpayuq, iskayninku munaspalla utaq kamachiy saqisqan causakunawanlla tukuchikunman.`,
      ],
    },
    ay: {
      titulo: `Contratonaka (alquiler, alaña, manu)`,
      respuesta: `Contratox pä jan ukax juk'amp jaqinakan arust'awipawa, jupanak taypin mä kamachi relación luri, mayjt'ayi jan ukax tukuyi. Firmktaxa partenak taypin kamachi ukham ch'amaniwa, ukatwa janïr firmkasax walik liyt'am, mä copia imam.`,
      pasos: [
        `Taqpach contrato liyt'am, jan amuykta cláusulanak qhanañchapxañapatak mayim.`,
        `Uta, uraqi, anticrético ukanakatakixa notario nayraqatan lurañasa, Derechos Reales ukan qillqantañasa walikiwa.`,
        `Maya partex jan phuqkchixa, pruebanak imam, mä abogado civilar jiskt'am.`,
      ],
      keywords: ['contrato', 'arustaw', 'alja', 'manu', 'firma', 'alquiler', 'anticretico', 'uraqi', 'yapu'],
      citas: [
        `Pä jan ukax juk'amp jaqinakax mä kamachi relación lurañataki, mayjt'ayañataki jan ukax tukuyañatak arust'apxi ukhaw contrato utji.`,
        `Contratox contratante partenak taypin kamachi ukham ch'amaniwa, paypacha munasa jan ukax kamachin jaytat causanakampikiw tukuyasispa.`,
      ],
    },
  },

  privacidad: {
    en: {
      titulo: `My data and my privacy`,
      respuesta: `Your privacy is a constitutional right. On Ama Llulla, conversations with Lulu are not stored: they live only on the screen and are erased when you leave or tap "clear conversation". If someone misuses or publishes your data, there is the Privacy Protection Action.`,
      pasos: [
        `Do not share your ID card number or bank details in the chat.`,
        `Use the "clear conversation" button when you finish.`,
      ],
      keywords: ['data', 'privacy', 'private', 'stored', 'store', 'save', 'saved', 'information', 'personal', 'delete', 'erase', 'conversation', 'image', 'secure'],
      citas: [
        `It recognizes the right to privacy, intimacy, honor, reputation, one's own image and dignity.`,
        `Anyone who is prevented from knowing, objecting to, correcting or deleting their data in public or private files, or whose intimacy, image or honor is affected, can file the Privacy Protection Action.`,
      ],
    },
    qu: {
      titulo: `Datoykuna, pakasqa kayniy`,
      respuesta: `Pakasqa kayniykiqa constitucional derechomi. Ama Llullapiqa luluwan rimasqaykikunaqa mana waqaychakunchu: pantallallapi kanku, lluqsispa utaq "rimasqata pichay" ñit'ispa pichakunku. Pipas datoykikunata mana allinta llamk'achin utaq rikuchin chayqa, Acción de Protección de Privacidad nisqa kan.`,
      pasos: [
        `Ama chatpi carnet yupayniykita, banco datoykikunatapas willaychu.`,
        `Tukuspaqa "rimasqata pichay" botónta llamk'achiy.`,
      ],
      keywords: ['dato', 'paka', 'waqaycha', 'pichay', 'rimasqa', 'privacidad'],
      citas: [
        `Pakasqa kayman, intimidadman, honraman, honorman, kikin imagenman, dignidadmanpas derechota riqsin.`,
        `Pipas archivos públicos utaq privados nisqakunapi datonkunata yachayta, objetayta, allinchayta utaq pichayta mana atinchu, utaq intimidadnin, imagennin, honran k'irisqa kan chayqa, Acción de Protección de Privacidad nisqata churayta atin.`,
      ],
    },
    ay: {
      titulo: `Datonakaja, imantat jakawija`,
      respuesta: `Imantat jakawimax constitucional derechowa. Ama Llullanxa lulumpi arsutanakamax janiw imaskiti: pantallanakiw utji, mistusa jan ukax "arsutanak chhaqtayaña" limt'asa chhaqtayasi. Khitis datonakam jan walik apnaqi jan ukax uñacht'ayi ukhaxa, Acción de Protección de Privacidad utjiwa.`,
      pasos: [
        `Chatan carnet jakhuma, banco datonakamsa jan yatiyamti.`,
        `Tukuyasax "arsutanak chhaqtayaña" botón apnaqam.`,
      ],
      keywords: ['dato', 'imanta', 'chhaqtaya', 'arsuta', 'privacidad'],
      citas: [
        `Imantat jakawir, intimidadar, honrar, honorar, pachpa imagenar, dignidadar derecho uñt'i.`,
        `Khitis archivos públicos jan ukax privados ukanakan datonakap yatiña, objetaña, askichaña jan ukax chhaqtayañ jan atki, jan ukax intimidadapa, imagenapa, honrapa usuchjatächi ukhaxa, Acción de Protección de Privacidad uchaspawa.`,
      ],
    },
  },

  precio: {
    en: {
      titulo: `How much a lawyer costs`,
      respuesta: `On Ama Llulla each lawyer publishes a fixed price per session, visible to everyone and with no hidden costs. You can filter by maximum price and by specialty in the "lawyers" tab. Several offer a free first consultation.`,
      pasos: ['Open "lawyers" and use the maximum price filter.', 'Compare profiles before booking.'],
      keywords: ['much', 'cost', 'costs', 'price', 'prices', 'fee', 'fees', 'charge', 'charges', 'expensive', 'cheap', 'rate'],
    },
    qu: {
      titulo: `Huk abogado hayk'ataq`,
      respuesta: `Ama Llullapiqa sapa abogadom sapa sesiónpaq kikin chanita churan, llapa runa rikunanpaq, mana pakasqa gastokunayuq. "abogadokuna" nisqapi aswan hatun chaniwan, especialidadwanpas filtrayta atinki. Wakinkunaqa ñawpaq tapuyta mana qullqiyuq qunku.`,
      pasos: [`"abogadokuna" kichay, aswan hatun chani filtrota llamk'achiy.`, `Manaraq citata churaspa perfilkunata tupachiy.`],
      keywords: ['hayka', 'chani', 'cobra', 'precio', 'tarifa'],
    },
    ay: {
      titulo: `Mä abogadox qhawqhasa`,
      respuesta: `Ama Llullanxa sapa abogadow sapa sesióntak pachpa chani uchi, taqinin uñjañapataki, jan imantat gastonakani. "abogadonaka" ukan juk'amp jach'a chanimpi, especialidadampi filtrasmawa. Yaqhipanakax nayrir jiskt'äwi inaki churapxi.`,
      pasos: [`"abogadonaka" jist'arama, juk'amp jach'a chani filtro apnaqam.`, `Janïr cita uchkasax perfilanak kikipt'ayam.`],
      keywords: ['qhawq', 'chani', 'cobra', 'precio', 'tarifa'],
    },
  },
}

// Agrega i18n a cada tema y resumen_i18n a cada cita, sin tocar los campos en español.
for (const topic of [...knowledgeBase, ...platformTopics]) {
  const byLanguage = translations[topic.id]
  if (!byLanguage) continue
  topic.i18n = {}
  for (const [language, { citas, ...fields }] of Object.entries(byLanguage)) {
    topic.i18n[language] = fields
    ;(topic.citas || []).forEach((cita, i) => {
      cita.resumen_i18n = { ...cita.resumen_i18n, [language]: citas[i] }
    })
  }
}
