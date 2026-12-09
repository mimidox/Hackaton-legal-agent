// Diccionarios y función de traducción, compartidos por la interfaz (i18n.jsx) y por Lulu.
import es from './es.js'
import qu from './qu.js'
import ay from './ay.js'
import en from './en.js'

export const dictionaries = { es, qu, ay, en }

// Formato de fechas y números: el navegador no tiene formato propio para quechua ni aymara.
export const intlLocales = { es: 'es-BO', qu: 'es-BO', ay: 'es-BO', en: 'en-US' }

const isDev = Boolean(import.meta.env?.DEV)
const warned = new Set()

function interpolate(text, params) {
  if (!params) return text
  return text.replace(/\{(\w+)\}/g, (match, name) => (params[name] !== undefined ? String(params[name]) : match))
}

/** ¿Existe la clave en español? (sirve para datos guardados antes de esta fase, que pueden ser texto). */
export function hasKey(key) {
  return typeof key === 'string' && (key in es || `${key}.one` in es)
}

/**
 * Traduce una clave. Plural: si params.count existe y hay 'clave.one' y 'clave.other', elige una.
 * Si falta la clave en el idioma, usa el español (y avisa en desarrollo).
 */
export function translate(language, key, params) {
  let finalKey = key
  if (params && typeof params.count === 'number' && `${key}.one` in es) {
    finalKey = `${key}.${params.count === 1 ? 'one' : 'other'}`
  }
  const dict = dictionaries[language] ?? es
  let text = dict[finalKey]
  if (text === undefined || text === '') {
    if (isDev && !warned.has(`${language}:${finalKey}`)) {
      warned.add(`${language}:${finalKey}`)
      console.warn(`[i18n] falta la clave "${finalKey}" en "${language}"; se usa el español.`)
    }
    text = es[finalKey] ?? finalKey
  }
  return interpolate(text, params)
}
