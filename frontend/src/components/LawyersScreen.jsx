import { useState } from 'react'
import { lawyers } from '../data/lawyers.js'

const paymentMethods = [
  { key: 'qr', label: 'QR de prueba', icon: '▦' },
  { key: 'tarjeta', label: 'Tarjeta de prueba', icon: '💳' },
]

function toLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatAppointmentDate(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es-BO', { dateStyle: 'long' }).format(
    new Date(year, month - 1, day, 12),
  )
}

function getPriceAmount(lawyer) {
  return Number(lawyer.price.match(/\d+/)?.[0])
}

export default function LawyersScreen({ onSaveAppointment }) {
  const [step, setStep] = useState('list')
  const [selectedLawyer, setSelectedLawyer] = useState(null)
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return toLocalDateString(tomorrow)
  })
  const [appointmentTime, setAppointmentTime] = useState('10:00')
  const [paymentMethod, setPaymentMethod] = useState('qr')
  const [pendingAppointment, setPendingAppointment] = useState(null)
  const [confirmedAppointment, setConfirmedAppointment] = useState(null)
  const [error, setError] = useState('')

  function openLawyer(lawyer) {
    setSelectedLawyer(lawyer)
    setError('')
    setStep('profile')
  }

  function continueToPayment(event) {
    event.preventDefault()
    setError('')

    if (!appointmentDate || !appointmentTime) {
      setError('Selecciona una fecha y una hora para continuar.')
      return
    }

    const price = getPriceAmount(selectedLawyer)
    if (!Number.isFinite(price)) {
      setError('No se pudo determinar el precio de esta consulta.')
      return
    }

    const confirmationCode = `AL-${Date.now().toString(36).toUpperCase()}`
    setPendingAppointment({
      id: confirmationCode,
      confirmationCode,
      lawyerId: selectedLawyer.id,
      lawyerName: selectedLawyer.name,
      specialty: selectedLawyer.specialty,
      appointmentDate,
      appointmentTime,
      price,
      paymentMethod,
      createdAt: new Date().toISOString(),
    })
    setStep('payment')
  }

  function confirmPayment() {
    setError('')
    const appointment = {
      ...pendingAppointment,
      paymentMethod,
      status: 'confirmada',
    }

    try {
      onSaveAppointment(appointment)
      setConfirmedAppointment(appointment)
      setStep('success')
    } catch (saveError) {
      setError(`No se pudo guardar la cita: ${saveError.message}`)
    }
  }

  function returnToLawyerList() {
    setSelectedLawyer(null)
    setPendingAppointment(null)
    setConfirmedAppointment(null)
    setError('')
    setStep('list')
  }

  if (step === 'list') {
    return (
      <section className="lawyers-screen">
        <div className="lawyers-heading">
          <h2 className="lawyers-title">Encuentra tu abogado</h2>
          <p>Revisa los perfiles y agenda una consulta.</p>
        </div>
        <div className="lawyers-list">
          {lawyers.map((lawyer) => (
            <article className="lawyer-list-card" key={lawyer.id}>
              <div className="lawyer-list-avatar" style={{ background: lawyer.gradient }}>
                {lawyer.avatar}
              </div>
              <div className="lawyer-list-info">
                <div className="lawyer-list-name-row">
                  <h3>{lawyer.name}</h3>
                  {lawyer.verifiedPublicRegistry && <span title="Perfil verificado">✓</span>}
                </div>
                <p>{lawyer.specialty}</p>
                <div className="lawyer-list-meta">
                  <span>{lawyer.price}</span>
                  <span>⭐ {lawyer.rating}</span>
                </div>
                <button
                  className="lawyer-profile-button"
                  type="button"
                  onClick={() => openLawyer(lawyer)}
                >
                  Ver perfil
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    )
  }

  if (step === 'payment' || step === 'success') {
    const appointment = step === 'success' ? confirmedAppointment : pendingAppointment

    return (
      <section className="appointment-screen">
        <button
          className="lawyer-back-button"
          type="button"
          onClick={step === 'success' ? returnToLawyerList : () => setStep('profile')}
        >
          {step === 'success' ? '← Ver abogados' : '← Volver al perfil'}
        </button>

        {step === 'payment' ? (
          <>
            <div className="appointment-heading">
              <span className="appointment-step">PAGO SIMULADO</span>
              <h2>Pasarela de pago</h2>
              <p>No se realizará ningún cobro real ni necesitas ingresar datos bancarios.</p>
            </div>

            <div className="appointment-summary">
              <p className="appointment-summary-title">Resumen de tu cita</p>
              <strong>{appointment.lawyerName}</strong>
              <span>{appointment.specialty}</span>
              <span>{formatAppointmentDate(appointment.appointmentDate)} · {appointment.appointmentTime}</span>
              <div className="appointment-total">
                <span>Total simulado</span>
                <strong>Bs. {appointment.price}</strong>
              </div>
            </div>

            <fieldset className="payment-methods">
              <legend>Método de pago (demostración)</legend>
              {paymentMethods.map((method) => (
                <label
                  className={`payment-method${paymentMethod === method.key ? ' payment-method-active' : ''}`}
                  key={method.key}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={method.key}
                    checked={paymentMethod === method.key}
                    onChange={() => setPaymentMethod(method.key)}
                  />
                  <span className="payment-method-icon">{method.icon}</span>
                  <span>{method.label}</span>
                </label>
              ))}
            </fieldset>

            {error && <p className="appointment-error" role="alert">{error}</p>}
            <button className="appointment-primary-button" type="button" onClick={confirmPayment}>
              Confirmar pago y guardar cita
            </button>
          </>
        ) : (
          <div className="appointment-success">
            <div className="appointment-success-icon" aria-hidden="true">✓</div>
            <span className="appointment-step">SIMULACIÓN COMPLETADA</span>
            <h2>¡Tu cita está guardada!</h2>
            <p>
              La cita con {appointment.lawyerName} se guardó en este dispositivo.
              No se realizó ningún cobro.
            </p>
            <div className="appointment-summary">
              <strong>{formatAppointmentDate(appointment.appointmentDate)}</strong>
              <span>{appointment.appointmentTime} · Bs. {appointment.price}</span>
              <span>Código: {appointment.confirmationCode}</span>
            </div>
            <button className="appointment-primary-button" type="button" onClick={returnToLawyerList}>
              Volver a los abogados
            </button>
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="appointment-screen">
      <button className="lawyer-back-button" type="button" onClick={returnToLawyerList}>
        ← Ver abogados
      </button>

      <div className="lawyer-profile-card">
        <div className="lawyer-profile-avatar" style={{ background: selectedLawyer.gradient }}>
          {selectedLawyer.avatar}
        </div>
        {selectedLawyer.verifiedPublicRegistry && (
          <span className="lawyer-verified">✓ Perfil verificado</span>
        )}
        <h2>{selectedLawyer.name}</h2>
        <p className="lawyer-profile-specialty">{selectedLawyer.specialty}</p>
        <div className="lawyer-profile-stats">
          <span>⭐ {selectedLawyer.rating}</span>
          <span>{selectedLawyer.cases}</span>
          <strong>{selectedLawyer.price}</strong>
        </div>
        <div className="lawyer-profile-tags">
          {selectedLawyer.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}
        </div>
      </div>

      <form className="appointment-form" onSubmit={continueToPayment}>
        <h3>Agenda tu cita</h3>
        <p>El horario es una solicitud de cita para esta demostración.</p>
        <label>
          Fecha
          <input
            type="date"
            min={toLocalDateString(new Date())}
            value={appointmentDate}
            onChange={(event) => setAppointmentDate(event.target.value)}
            required
          />
        </label>
        <label>
          Hora
          <input
            type="time"
            value={appointmentTime}
            onChange={(event) => setAppointmentTime(event.target.value)}
            required
          />
        </label>
        {error && <p className="appointment-error" role="alert">{error}</p>}
        <button className="appointment-primary-button" type="submit">
          Continuar al pago simulado
        </button>
      </form>
    </section>
  )
}
