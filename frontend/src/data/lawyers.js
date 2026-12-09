// Abogados FICTICIOS para la demostración del MVP.
// Las matrículas coinciden con el registro simulado de data/sraRegistry.js.
// Los textos visibles se guardan como CLAVES de src/locales (specialty.*, language.*,
// modality.*, tag.*, lawyer.specialty.*); la interfaz los traduce con t().

export const specialties = [
  { key: 'familia' },
  { key: 'penal' },
  { key: 'laboral' },
  { key: 'civil' },
  { key: 'violencia' },
]

// códigos de idioma: se muestran con t(`language.${codigo}`)
export const lawyerLanguages = ['es', 'qu', 'ay', 'en']

export const seedLawyers = [
  {
    id: 1,
    matricula: 'RPA-LP-10234',
    name: 'dra. maría quispe',
    specialtyKeys: ['familia', 'violencia'],
    specialtyKey: 'lawyer.specialty.1',
    priceAmount: 300,
    rating: 4.8,
    casesCount: 127,
    languages: ['es', 'qu'],
    modality: 'online',
    availabilityDays: [1, 2, 3, 4, 5],
    firstFree: true,
    gradient: 'linear-gradient(135deg, var(--pink), var(--blue))',
  },
  {
    id: 2,
    matricula: 'RPA-LP-08711',
    name: 'dr. javier condori',
    specialtyKeys: ['penal'],
    specialtyKey: 'lawyer.specialty.2',
    priceAmount: 450,
    rating: 4.9,
    casesCount: 203,
    languages: ['es', 'ay'],
    modality: 'presencial',
    availabilityDays: [1, 3, 5],
    firstFree: false,
    extraTags: ['tag.urgent24h'],
    gradient: 'linear-gradient(135deg, var(--blue), var(--cyan))',
  },
  {
    id: 3,
    matricula: 'RPA-CB-11502',
    name: 'dra. valeria fernández',
    specialtyKeys: ['laboral'],
    specialtyKey: 'lawyer.specialty.3',
    priceAmount: 250,
    rating: 4.7,
    casesCount: 89,
    languages: ['es'],
    modality: 'online',
    availabilityDays: [2, 4, 6],
    firstFree: true,
    gradient: 'linear-gradient(135deg, var(--cyan), var(--turq))',
  },
  {
    id: 4,
    matricula: 'RPA-SC-09876',
    name: 'dr. ramiro flores',
    specialtyKeys: ['civil'],
    specialtyKey: 'lawyer.specialty.4',
    priceAmount: 350,
    rating: 4.6,
    casesCount: 156,
    languages: ['es', 'en'],
    modality: 'presencial',
    availabilityDays: [1, 2, 3, 4, 5, 6],
    firstFree: false,
    gradient: 'linear-gradient(135deg, var(--turq), var(--gold))',
  },
  {
    id: 5,
    matricula: 'RPA-LP-12045',
    name: 'dra. cecilia mamani',
    specialtyKeys: ['familia'],
    specialtyKey: 'lawyer.specialty.5',
    priceAmount: 280,
    rating: 4.9,
    casesCount: 174,
    languages: ['es', 'qu'],
    modality: 'online',
    availabilityDays: [2, 3, 4, 5, 6],
    firstFree: true,
    gradient: 'linear-gradient(135deg, var(--pink), var(--gold))',
  },
]

// Devuelve claves de traducción (tag.*, modality.*, language.*).
export function lawyerTags(lawyer) {
  return [
    ...(lawyer.firstFree ? ['tag.firstFree'] : []),
    `modality.${lawyer.modality}`,
    ...lawyer.languages.filter((lang) => lang !== 'es').map((lang) => `language.${lang}`),
    ...(lawyer.extraTags || []),
  ]
}

// Descripción de la especialidad: clave propia (abogados de la demo) o armada con specialtyKeys.
export function lawyerSpecialty(lawyer, t) {
  if (lawyer.specialtyKey) return t(lawyer.specialtyKey)
  return specialtyFromKeys(lawyer.specialtyKeys, t)
}

// Especialidad guardada en una cita: clave, 'areas:familia,penal' o texto (citas viejas).
export function appointmentSpecialty(value, t, tv) {
  if (value.startsWith('areas:')) return specialtyFromKeys(value.slice(6).split(','), t)
  return tv(value)
}

export function specialtyFromKeys(keys, t) {
  const areas = specialties.filter((s) => keys.includes(s.key)).map((s) => t(`specialty.${s.key}`))
  return t('specialty.lawOf', { areas: areas.join(' · ') })
}
