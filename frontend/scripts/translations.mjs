// Reúne todos los textos traducibles (interfaz + Lulu) en filas: { clave, es, qu, ay, en }.
// Lo usan export-translations.mjs (CSV para revisión) y check-translations.mjs (verificación).
import { dictionaries } from '../src/locales/index.js'
import { knowledgeBase, platformTopics } from '../src/lulu/knowledgeBase.js'

export const LANGUAGES = ['es', 'qu', 'ay', 'en']

// Textos de quechua y aymara que no necesitan revisión: son iguales en todos los idiomas
// (nombres de idiomas en su propia lengua, saludos de bienvenida, la frase bilingüe).
const NO_REVIEW = new Set(['welcome.ask', 'welcome.title', 'screen.explorar.title', 'screen.lulu.title', 'nav.lulu', 'lulu.avatarAlt'])
const NO_REVIEW_PREFIXES = ['lang.option.', 'welcome.greeting.']

export function interfaceRows() {
  return Object.keys(dictionaries.es).map((clave) => ({
    clave,
    es: dictionaries.es[clave],
    qu: dictionaries.qu[clave],
    ay: dictionaries.ay[clave],
    en: dictionaries.en[clave],
  }))
}

export function luluRows() {
  const rows = []
  const add = (clave, get) => rows.push({ clave, ...Object.fromEntries(LANGUAGES.map((l) => [l, get(l)])) })
  for (const topic of [...knowledgeBase, ...platformTopics]) {
    const tr = (l) => (l === 'es' ? topic : topic.i18n?.[l])
    const base = `lulu.kb.${topic.id}`
    add(`${base}.titulo`, (l) => tr(l)?.titulo)
    add(`${base}.respuesta`, (l) => tr(l)?.respuesta)
    ;(topic.pasos || []).forEach((_, i) => add(`${base}.paso.${i + 1}`, (l) => tr(l)?.pasos?.[i]))
    add(`${base}.keywords`, (l) => tr(l)?.keywords?.join(', '))
    ;(topic.citas || []).forEach((cita, i) =>
      add(`${base}.cita.${i + 1} (${cita.articulo})`, (l) => (l === 'es' ? cita.resumen : cita.resumen_i18n?.[l])))
  }
  return rows
}

/** ¿Hay que revisar la traducción de esta fila en este idioma (qu o ay)? */
export function needsReview(row, language) {
  if (NO_REVIEW.has(row.clave) || NO_REVIEW_PREFIXES.some((p) => row.clave.startsWith(p))) return false
  // Todas las demás traducciones al quechua y aymara son preliminares.
  return true
}
