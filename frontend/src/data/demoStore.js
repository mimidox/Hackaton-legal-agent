import { readUsers } from './auth.js'
import { readUserPortal, writeUserPortal } from './userPortal.js'
import { readSavedAppointments, replaceSavedAppointments } from './appointments.js'
import { splitPayment, toLocalDateString } from '../utils/format.js'

export const stages = ['Orientación', 'Preparación', 'Presentado', 'En revisión', 'Audiencia', 'Concluido']
export function totals(appointments) {
  return appointments.reduce((r, a) => {
    if (a.status === 'cancelada' || a.refundStatus === 'devuelta') { r.refunds += a.refundAmount ?? a.price; return r }
    if (!a.paidAt && !['confirmada', 'completada'].includes(a.status)) return r
    const s = splitPayment(a.price)
    r.gross += a.price; r.commission += a.commission ?? s.commission; r.net += a.lawyerReceives ?? s.lawyerReceives
    return r
  }, { gross: 0, commission: 0, net: 0, refunds: 0 })
}
export function linkedRecords(appointments) {
  const users = readUsers().filter(u => u.role === 'common')
  return appointments.flatMap(a => {
    const client = users.find(u => u.id === a.bookedBy)
    if (!client) return []
    const p = readUserPortal(client.id)
    return [{ appointment: a, client: { id: client.id, name: client.name }, cases: p.cases.filter(c => c.appointmentId === a.id), documents: p.documents.filter(d => d.sharedWith?.lawyerId === a.lawyerId), messages: p.messages.filter(m => m.appointmentId === a.id) }]
  })
}
export function ensureCase(user, appointment) {
  if (user.role !== 'common' || appointment.bookedBy !== user.id || appointment.status === 'cancelada') return
  const p = readUserPortal(user.id)
  if (p.cases.some(c => c.appointmentId === appointment.id)) return
  writeUserPortal(user.id, { ...p, cases: [{ id: `linked-${appointment.id}`, appointmentId: appointment.id, title: 'Consulta jurídica (demo)', caseNumber: `DEMO-${appointment.id.slice(-8)}`, stage: 'Orientación', deadline: '', createdAt: new Date().toISOString() }, ...p.cases] })
}
export function advanceCase(user, appointmentId, caseId, stage) {
  const a = readSavedAppointments().appointments.find(x => x.id === appointmentId)
  if (user.role !== 'professional' || !a || a.lawyerId !== user.lawyerId || a.status === 'cancelada' || !stages.includes(stage)) throw new Error('Operación no permitida (demo).')
  const p = readUserPortal(a.bookedBy)
  if (!p.cases.some(c => c.id === caseId && c.appointmentId === a.id)) throw new Error('Caso no encontrado.')
  writeUserPortal(a.bookedBy, { ...p, cases: p.cases.map(c => c.id === caseId ? { ...c, stage } : c) })
}
export function seedDemo() {
  const old = readSavedAppointments().appointments
  if (old.some(a => a.id === 'demo-linked-1')) return
  const date = new Date(); date.setDate(date.getDate() + 1)
  while (![1,2,3,4,5].includes(date.getDay())) date.setDate(date.getDate()+1)
  const a = { id: 'demo-linked-1', lawyerId: 1, lawyerName: 'Dra. María Quispe', specialty: 'lawyer.specialty.1', appointmentDate: toLocalDateString(date), appointmentTime: '10:00', price: 300, ...splitPayment(300), paymentMethod: 'qr', createdAt: new Date().toISOString(), paidAt: new Date().toISOString(), bookedBy: 'demo-common', status: 'confirmada', confirmationCode: 'DEMO-001' }
  if (old.some(x => x.lawyerId === 1 && x.appointmentDate === a.appointmentDate && x.appointmentTime === a.appointmentTime && x.status !== 'cancelada')) throw new Error('Horario de ejemplo ocupado.')
  replaceSavedAppointments([a, ...old]); ensureCase({id:'demo-common', role:'common'}, a)
}
export function resetDemo() {
  // Deliberadamente conserva las claves de otras aplicaciones del mismo origen.
  for (const key of Object.keys(window.localStorage)) if (key.startsWith('ama-llulla-') && key !== 'ama-llulla-language') window.localStorage.removeItem(key)
  seedDemo()
}
