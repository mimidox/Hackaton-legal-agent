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
}

export function readSavedAppointments() {
  try {
    const stored = window.localStorage.getItem(storageKey)
    if (!stored) return { appointments: [], error: '' }

    const appointments = JSON.parse(stored)
    if (!Array.isArray(appointments) || !appointments.every(isSavedAppointment)) {
      throw new Error('Los datos guardados no tienen un formato válido.')
    }

    return { appointments, error: '' }
  } catch (error) {
    return {
      appointments: [],
      error: `No se pudieron leer las citas guardadas: ${error.message}`,
    }
  }
}

export function saveAppointment(appointment, currentAppointments) {
  const appointments = [appointment, ...currentAppointments]
  window.localStorage.setItem(storageKey, JSON.stringify(appointments))
  return appointments
}
