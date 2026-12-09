// npm run i18n:export — genera traducciones.csv en la raíz del repo para que hablantes
// nativos revisen el quechua y el aymara. Columnas: clave, español, quechua, aymara, english, revisar.
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { interfaceRows, luluRows, needsReview } from './translations.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const out = join(root, 'traducciones.csv')

const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
const rows = [...interfaceRows(), ...luluRows()]
const counts = { qu: 0, ay: 0 }

const lines = [['clave', 'español', 'quechua', 'aymara', 'english', 'revisar'].map(cell).join(',')]
for (const row of rows) {
  const review = ['qu', 'ay'].filter((language) => needsReview(row, language))
  review.forEach((language) => { counts[language] += 1 })
  const mark = review.length ? `sí (${review.join(', ')})` : 'no'
  lines.push([row.clave, row.es, row.qu, row.ay, row.en, mark].map(cell).join(','))
}

// BOM para que Excel abra bien las tildes y la ñ.
writeFileSync(out, `﻿${lines.join('\r\n')}\r\n`, 'utf8')
console.log(`traducciones.csv: ${rows.length} filas (${interfaceRows().length} de interfaz, ${luluRows().length} de Lulu)`)
console.log(`marcadas para revisar: quechua ${counts.qu}, aymara ${counts.ay}`)
console.log(`archivo: ${out}`)
