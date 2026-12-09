// npm run i18n:check — falla si los 4 idiomas no tienen exactamente las mismas claves
// o si alguna está vacía (interfaz y respuestas de Lulu).
import { dictionaries } from '../src/locales/index.js'
import { LANGUAGES, luluRows } from './translations.mjs'

const errors = []
const reference = Object.keys(dictionaries.es)

for (const language of LANGUAGES) {
  const dict = dictionaries[language]
  const keys = Object.keys(dict)
  for (const key of reference) if (!(key in dict)) errors.push(`${language}: falta la clave "${key}"`)
  for (const key of keys) if (!(key in dictionaries.es)) errors.push(`${language}: clave "${key}" que no existe en es.js`)
  for (const key of keys) {
    if (typeof dict[key] !== 'string' || dict[key].trim() === '') errors.push(`${language}: la clave "${key}" está vacía`)
  }
}

for (const row of luluRows()) {
  for (const language of LANGUAGES) {
    const value = row[language]
    if (typeof value !== 'string' || value.trim() === '') errors.push(`lulu ${language}: "${row.clave}" está vacío`)
  }
}

if (errors.length) {
  console.error(`i18n:check falló (${errors.length} problemas):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}
console.log(`i18n:check correcto: ${reference.length} claves de interfaz y ${luluRows().length} textos de Lulu, iguales y completos en ${LANGUAGES.join(', ')}.`)
