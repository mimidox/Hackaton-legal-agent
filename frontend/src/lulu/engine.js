// Motor de Lulu: búsqueda local (RAG sin servidor) sobre knowledgeBase.js.
// Lulu SOLO cita normas que están en la base verificada. Si no encuentra
// un tema, lo dice y no da ninguna cita.

import { knowledgeBase, platformTopics } from './knowledgeBase.js'
import { translate } from '../locales/index.js'

const KEYWORD_SCORE = 3
const TEXT_SCORE = 1
// Mínimo para considerar que un tema responde la consulta:
// al menos una palabra clave, o tres coincidencias en el título o la respuesta.
const MIN_SCORE = 3
// Un segundo tema solo suma sus citas si su puntaje es cercano al del primero.
const SECONDARY_RATIO = 0.8

const STOPWORDS = new Set([
  'a', 'al', 'algo', 'alguien', 'ante', 'aqui', 'asi', 'aun', 'bien', 'cada', 'como', 'con', 'contra',
  'cual', 'cuando', 'de', 'del', 'desde', 'donde', 'el', 'ella', 'ellas', 'ellos', 'en', 'entre', 'era',
  'es', 'esa', 'ese', 'eso', 'esta', 'estan', 'estar', 'este', 'esto', 'estoy', 'fue', 'ha', 'hace',
  'hacer', 'hago', 'han', 'hasta', 'hay', 'la', 'las', 'le', 'les', 'lo', 'los', 'mas', 'me', 'mi',
  'mis', 'mucho', 'muy', 'nada', 'ni', 'no', 'nos', 'o', 'para', 'pero', 'poco', 'por', 'porque', 'puedo',
  'que', 'quiero', 'se', 'sea', 'ser', 'si', 'sin', 'sobre', 'son', 'soy', 'su', 'sus', 'tambien',
  'te', 'tengo', 'ti', 'tiene', 'todo', 'tu', 'tus', 'un', 'una', 'uno', 'unos', 'unas', 'y', 'ya', 'yo',
  'hola', 'favor', 'saber', 'debo', 'tiene', 'ayuda', 'ayudame', 'pasa', 'paso',
])

// Palabras vacías de los otros idiomas: solo se usan cuando la app está en ese idioma.
const STOPWORDS_BY_LANGUAGE = {
  en: new Set([
    'i', 'im', 'me', 'my', 'mine', 'you', 'your', 'he', 'she', 'it', 'its', 'we', 'they', 'him', 'her', 'them',
    'his', 'their', 'our', 'a', 'an', 'the', 'and', 'or', 'but', 'if', 'of', 'to', 'in', 'on', 'at', 'for',
    'with', 'from', 'by', 'about', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'do', 'does', 'did',
    'have', 'has', 'had', 'what', 'which', 'who', 'how', 'why', 'when', 'where', 'can', 'could', 'should',
    'would', 'will', 'not', 'no', 'so', 'this', 'that', 'there', 'here', 'want', 'need', 'help', 'please',
    'hi', 'hello', 's', 't', 'doesn', 'don', 'didn', 'isn', 'can', 'cant', 'won', 'know', 'tell',
  ]),
  qu: new Set(['mana', 'kan', 'kani', 'kanki', 'huk', 'chay', 'kay', 'ima', 'imata', 'imataq', 'ari', 'utaq', 'hina', 'ichaqa', 'napaykullayki']),
  ay: new Set(['jan', 'janiw', 'uka', 'aka', 'ma', 'kuna', 'kunsa', 'ukax', 'jisa', 'utji', 'ukat', 'ukampis', 'kamisaki']),
}

// En quechua y aymara las palabras se arman con sufijos (maqa-wan, qusa-y-pa): sus palabras
// clave son raíces y también cuentan como comienzo de palabra (si tienen 4 letras o más).
const PREFIX_LANGUAGES = new Set(['qu', 'ay'])
const MIN_PREFIX = 4

/** minúsculas, sin tildes y sin signos */
export function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/['’]/g, '') // llamk'ay → llamkay (quechua y aymara usan apóstrofo)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** lematización mínima: quita la "s" o "es" final del plural */
function stem(word) {
  if (word.length > 4 && word.endsWith('es') && 'nrldzj'.includes(word[word.length - 3])) {
    return word.slice(0, -2) // pensiones → pension, mujeres → mujer
  }
  if (word.length > 3 && word.endsWith('s')) {
    return word.slice(0, -1) // hijos → hijo
  }
  return word
}

export function tokenize(text, language = 'es') {
  const extra = STOPWORDS_BY_LANGUAGE[language]
  return normalize(text)
    .split(' ')
    .filter((word) => word && !STOPWORDS.has(word) && !extra?.has(word))
    .map(stem)
}

const allTopics = [
  ...knowledgeBase.map((topic) => ({ topic, isPlatform: false })),
  ...platformTopics.map((topic) => ({ topic, isPlatform: true })),
]

// Índice por idioma: palabras clave del español MÁS las del idioma activo (mucha gente mezcla
// los dos). El texto se compara solo con el español, como antes, para no sumar coincidencias
// sueltas de palabras comunes de una traducción.
function buildIndex(language) {
  return allTopics.map((entry) => ({
    ...entry,
    keywords: new Set(entry.topic.keywords.map((k) => stem(normalize(k)))),
    localKeywords: language === 'es'
      ? []
      : (entry.topic.i18n?.[language]?.keywords ?? []).map((k) => stem(normalize(k))),
    text: new Set(tokenize(`${entry.topic.titulo} ${entry.topic.respuesta}`)),
  }))
}
const indexes = { es: buildIndex('es') }
const indexFor = (language) => (indexes[language] ??= buildIndex(language))

function matchesLocalKeyword(token, keywords, language) {
  return keywords.some((k) => token === k
    || (PREFIX_LANGUAGES.has(language) && k.length >= MIN_PREFIX && token.startsWith(k)))
}

/**
 * Puntúa cada tema y devuelve los mejores que pasan el umbral.
 * @returns {Array<{topic, isPlatform, score}>}
 */
export function retrieve(question, k = 2, language = 'es') {
  const tokens = [...new Set(tokenize(question, language))]
  if (tokens.length === 0) return []

  return indexFor(language)
    .map((entry) => {
      let score = 0
      for (const token of tokens) {
        if (entry.keywords.has(token) || matchesLocalKeyword(token, entry.localKeywords, language)) score += KEYWORD_SCORE
        else if (entry.text.has(token)) score += TEXT_SCORE
      }
      return { topic: entry.topic, isPlatform: entry.isPlatform, score }
    })
    .filter((result) => result.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}

// Textos del tema en el idioma activo (o en español si falta la traducción).
function localized(topic, language) {
  const tr = language === 'es' ? null : topic.i18n?.[language]
  return { respuesta: tr?.respuesta ?? topic.respuesta, pasos: tr?.pasos ?? topic.pasos ?? [] }
}

// La norma y el artículo no se traducen: son referencias oficiales. Solo el resumen.
function localizedCita(cita, language) {
  return { ...cita, resumen: (language !== 'es' && cita.resumen_i18n?.[language]) || cita.resumen }
}

/**
 * Responde una consulta usando solo la base local, en el idioma indicado.
 * original: el texto en español (para el botón "ver en español" en quechua y aymara).
 * @returns {{ text: string, pasos: string[], citas: object[], area: string|null,
 *             topicId: string|null, isPlatform: boolean, notFound: boolean,
 *             original: { text: string, pasos: string[], citas: object[] } }}
 */
export function answer(question, language = 'es') {
  const results = retrieve(question, 2, language)

  if (results.length === 0) {
    return {
      text: translate(language, 'lulu.notFound'),
      pasos: [],
      citas: [],
      area: null,
      topicId: null,
      isPlatform: false,
      notFound: true,
      original: { text: translate('es', 'lulu.notFound'), pasos: [], citas: [] },
    }
  }

  const [best, second] = results

  if (best.isPlatform) {
    const local = localized(best.topic, language)
    return {
      text: translate(language, 'lulu.platformPrefix') + local.respuesta,
      pasos: local.pasos,
      citas: [],
      area: best.topic.area ?? null,
      topicId: best.topic.id,
      isPlatform: true,
      notFound: false,
      original: { text: translate('es', 'lulu.platformPrefix') + best.topic.respuesta, pasos: best.topic.pasos || [], citas: [] },
    }
  }

  const citas = [...best.topic.citas]
  if (second && !second.isPlatform && second.score >= best.score * SECONDARY_RATIO) {
    for (const cita of second.topic.citas) {
      const repeated = citas.some((c) => c.url === cita.url && c.articulo === cita.articulo)
      if (!repeated) citas.push(cita)
    }
  }

  const local = localized(best.topic, language)
  return {
    text: local.respuesta,
    pasos: local.pasos,
    citas: citas.map((cita) => localizedCita(cita, language)),
    area: best.topic.area ?? null,
    topicId: best.topic.id,
    isPlatform: false,
    notFound: false,
    original: { text: best.topic.respuesta, pasos: best.topic.pasos || [], citas },
  }
}

const REMOTE_TIMEOUT_MS = 8000

/**
 * Modo IA opcional. Si existe VITE_LULU_API_URL, pide a ese servicio que redacte
 * la respuesta a partir de los artículos encontrados localmente.
 * Las citas SIEMPRE salen del buscador local, nunca del modelo.
 * Si el servicio falla o tarda más de 8 s, se usa la respuesta local sin mostrar error.
 */
export async function answerWithOptionalAI(question, language = 'es') {
  const local = answer(question, language)
  const apiUrl = import.meta.env.VITE_LULU_API_URL
  // Sin url, o sin normas encontradas, no se llama al modelo: así no puede inventar.
  // El servicio redacta en español: en los otros idiomas se usa la respuesta traducida local.
  if (!apiUrl || local.notFound || local.isPlatform || language !== 'es') return local

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REMOTE_TIMEOUT_MS)
  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pregunta: question,
        articulos: local.citas.map(({ norma, articulo, resumen }) => ({ norma, articulo, resumen })),
      }),
      signal: controller.signal,
    })
    if (!response.ok) return local
    const data = await response.json()
    const text = typeof data?.respuesta === 'string' ? data.respuesta.trim() : ''
    return text ? { ...local, text, fromAI: true } : local
  } catch {
    return local
  } finally {
    window.clearTimeout(timer)
  }
}
