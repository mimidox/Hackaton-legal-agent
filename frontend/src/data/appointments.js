import { splitPayment } from '../utils/format.js'

const storageKey = 'ama-llulla-appointments'

function isSavedAppointment(value) {
  return value
    && typeof value.id === 'string'
    && Number.isInteger(value.lawyerId)
    && typeof value.lawyerName === 'string'
    && typeof value.specialty === 'string'
    && typeof value.appointmentDate === 'string'
    && typeof value.appointmentTime === 'string'
    && Number.isFinite(value.price)
    && typeof value.paymentMethod === 'string'
    && typeof value.createdAt === 'string'
    // commission y lawyerReceives llegaron en la fase 3: las citas viejas no los tienen
    && (value.commission === undefined || Number.isFinite(value.commission))
    && (value.lawyerReceives === undefined || Number.isFinite(value.lawyerReceives))
    && (value.status === undefined || typeof value.status === 'string')
    && (value.paidAt === undefined || typeof value.paidAt === 'string')
    && (value.refundStatus === undefined || ['solicitada', 'devuelta'].includes(value.refundStatus))
    && (value.refundAmount === undefined || Number.isFinite(value.refundAmount))
    && (value.refundRequestedAt === undefined || typeof value.refundRequestedAt === 'string')
    && (value.refundedAt === undefined || typeof value.refundedAt === 'string')
    && (value.refundedCommission === undefined || Number.isFinite(value.refundedCommission))
    && (value.refundedProfessionalAmount === undefined || Number.isFinite(value.refundedProfessionalAmount))
}

// Completa el desglose de las citas guardadas antes de que existiera la comisión.
function withPaymentSplit(appointment) {
  if (Number.isFinite(appointment.commission) && Number.isFinite(appointment.lawyerReceives)) {
    return appointment
  }
  const { commission, lawyerReceives } = splitPayment(appointment.price)
  return { ...appointment, commission, lawyerReceives }
}

export function readSavedAppointments() {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (!stored) return { appointments: [], error: '' }

    const appointments = JSON.parse(stored)
    if (!Array.isArray(appointments) || !appointments.every(isSavedAppointment)) {
      throw new Error('invalid format')
    }

    return { appointments: appointments.map(withPaymentSplit), error: '' }
  } catch (error) {
    // error es una clave de traducción
    return { appointments: [], error: 'appointments.readError' }
  }
}

export function saveAppointment(appointment, currentAppointments) {
  const appointments = [appointment, ...currentAppointments]
  window.localStorage.setItem(storageKey, JSON.stringify(appointments))
  return appointments
}

export function updateAppointment(id, changes, currentAppointments) {
  const index = currentAppointments.findIndex((appointment) => appointment.id === id)
  if (index === -1) throw new Error(`appointment ${id} not found`)

  const appointments = currentAppointments.map((appointment) => (
    appointment.id === id ? { ...appointment, ...changes } : appointment
  ))
  window.localStorage.setItem(storageKey, JSON.stringify(appointments))
  return appointments
}

export function replaceSavedAppointments(appointments) {
  if (!Array.isArray(appointments) || !appointments.every(isSavedAppointment)) {
    throw new Error('invalid appointment backup')
  }
  const normalized = appointments.map(withPaymentSplit)
  window.localStorage.setItem(storageKey, JSON.stringify(normalized))
  return normalized
}
