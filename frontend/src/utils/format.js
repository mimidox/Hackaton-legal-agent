// Utilidades compartidas (antes estaban duplicadas en varias pantallas).

// Comisión de Ama Llulla por transacción (Canvas: 5–10 %).
// Ajusta este valor para que coincida con el Resumen Ejecutivo.
export const COMMISSION_RATE = 0.07

// locale: 'es-BO' (español, quechua y aymara) o 'en-US' (inglés), según el idioma activo.
export function formatAppointmentDate(value, locale = 'es-BO') {
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(year, month - 1, day, 12),
  )
}

export function toLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatBs(amount, locale = 'es-BO') {
  const rounded = Math.round(amount * 100) / 100
  return `Bs. ${rounded.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

export function splitPayment(total) {
  const commission = Math.round(total * COMMISSION_RATE * 100) / 100
  return { total, commission, lawyerReceives: Math.round((total - commission) * 100) / 100 }
}

export function initials(name) {
  return name
    .replace(/^(dra?\.)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
