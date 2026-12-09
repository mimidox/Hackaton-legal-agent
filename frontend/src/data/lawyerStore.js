// Abogados registrados desde el panel del abogado (se guardan en este dispositivo).
import { seedLawyers } from './lawyers.js'

const storageKey = 'ama-llulla-registered-lawyers'

const gradients = [
  'linear-gradient(135deg, var(--blue), var(--pink))',
  'linear-gradient(135deg, var(--gold), var(--pink))',
  'linear-gradient(135deg, var(--turq), var(--blue))',
]

function isLawyer(value) {
  return value
    && Number.isInteger(value.id)
    && typeof value.name === 'string'
    && typeof value.matricula === 'string'
    && Array.isArray(value.specialtyKeys)
    && Number.isFinite(value.priceAmount)
    && Array.isArray(value.languages)
}

// Perfiles guardados antes de la fase 6 tenían textos en español: se pasan a claves.
const legacyLanguages = { español: 'es', quechua: 'qu', aymara: 'ay', inglés: 'en' }
const legacyModalities = { 'online y presencial': 'ambas' }

function migrateLawyer(lawyer) {
  const { specialty, ...rest } = lawyer // la especialidad se arma con specialtyKeys
  return {
    ...rest,
    languages: lawyer.languages.map((lang) => legacyLanguages[lang] ?? lang),
    modality: legacyModalities[lawyer.modality] ?? lawyer.modality,
    availabilityDays: Array.isArray(lawyer.availabilityDays) ? lawyer.availabilityDays : [1, 2, 3, 4, 5],
  }
}

export function readRegisteredLawyers() {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (!stored) return []
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed.filter(isLawyer).map(migrateLawyer) : []
  } catch {
    return []
  }
}

export function saveRegisteredLawyer(data, current) {
  const existing = current.find((l) => l.matricula === data.matricula)
  const id = existing?.id ?? Math.max(100, ...current.map((l) => l.id), ...seedLawyers.map((l) => l.id)) + 1
  const lawyer = {
    rating: 0,
    casesCount: 0,
    gradient: gradients[id % gradients.length],
    availabilityDays: [1, 2, 3, 4, 5],
    ...existing,
    ...data,
    id,
    isNew: true,
  }
  const next = existing ? current.map((l) => (l.id === id ? lawyer : l)) : [...current, lawyer]
  window.localStorage.setItem(storageKey, JSON.stringify(next))
  return { lawyers: next, lawyer }
}

export function removeRegisteredLawyer(id, current) {
  const next = current.filter((l) => l.id !== id)
  window.localStorage.setItem(storageKey, JSON.stringify(next))
  return next
}

export function replaceRegisteredLawyers(lawyers) {
  if (!Array.isArray(lawyers) || !lawyers.every(isLawyer)) {
    throw new Error('invalid lawyer backup')
  }
  const normalized = lawyers.map(migrateLawyer)
  window.localStorage.setItem(storageKey, JSON.stringify(normalized))
  return normalized
}
