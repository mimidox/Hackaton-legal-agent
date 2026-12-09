import { useMemo, useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { appointmentSpecialty } from '../data/lawyers.js'
import { readAppointmentChecklist, writeAppointmentChecklist } from '../data/appointmentChecklist.js'
import { formatAppointmentDate, formatBs } from '../utils/format.js'
import ProfessionalDashboard from './ProfessionalDashboard.jsx'

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function firstAppointmentDate(appointments) {
  const today = localDateKey(new Date())
  const next = appointments
    .map((appointment) => appointment.appointmentDate)
    .filter((date) => date >= today)
    .sort()[0]
  return next ?? appointments.map((appointment) => appointment.appointmentDate).sort()[0] ?? today
}

export default function ProfessionalAppointmentsScreen({
  appointments = [],
  appointmentsError = '',
  userId,
  onCancelAppointment,
}) {
  const { t, tv, locale } = useI18n()
  const [selectedDate, setSelectedDate] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(`${firstAppointmentDate(appointments)}T12:00:00`),
  )
  const [checklist, setChecklist] = useState(() => readAppointmentChecklist(userId))
  const [cancellingId, setCancellingId] = useState(null)
  const [actionError, setActionError] = useState('')

  const appointmentsByDate = useMemo(() => {
    const grouped = new Map()
    appointments.forEach((appointment) => {
      const current = grouped.get(appointment.appointmentDate) ?? []
      current.push(appointment)
      grouped.set(appointment.appointmentDate, current)
    })
    return grouped
  }, [appointments])

  const weekdays = useMemo(() => {
    const monday = new Date(2024, 0, 1, 12)
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(monday)
      day.setDate(monday.getDate() + index)
      return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(day)
    })
  }, [locale])

  const monthDays = useMemo(() => {
    const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1, 12)
    const offset = (first.getDay() + 6) % 7
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(first)
      date.setDate(index - offset + 1)
      return {
        date,
        key: localDateKey(date),
        inMonth: date.getMonth() === calendarMonth.getMonth(),
      }
    })
  }, [calendarMonth])

  const visibleAppointments = [...(selectedDate
    ? appointmentsByDate.get(selectedDate) ?? []
    : appointments)]
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate)
      || a.appointmentTime.localeCompare(b.appointmentTime))

  function changeMonth(amount) {
    const nextMonth = new Date(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth() + amount,
      1,
      12,
    )
    setCalendarMonth(nextMonth)
    setSelectedDate(null)
  }

  function toggleAppointment(appointmentId) {
    const completedIds = new Set(checklist.completedIds)
    if (completedIds.has(appointmentId)) completedIds.delete(appointmentId)
    else completedIds.add(appointmentId)

    try {
      const next = [...completedIds]
      writeAppointmentChecklist(userId, next)
      setChecklist({ completedIds: next, error: '' })
    } catch {
      setChecklist((current) => ({ ...current, error: 'auth.storageError' }))
    }
  }

  function confirmCancellation(appointmentId) {
    try {
      onCancelAppointment(appointmentId)
      setCancellingId(null)
      setActionError('')
    } catch {
      setActionError('appointments.updateError')
    }
  }

  return (
    <section className="professional-appointments-screen">
      <ProfessionalDashboard appointments={appointments} />
      <div className="profile-appointments">
        <h2 className="profile-section-title">{t('professional.appointmentsListTitle')}</h2>
        <h3 className="professional-checklist-title">{t('professional.checklistTitle')}</h3>
        {appointmentsError && (
          <p className="appointment-error" role="alert">{tv(appointmentsError)}</p>
        )}
        {checklist.error && (
          <p className="appointment-error" role="alert">{t(checklist.error)}</p>
        )}
        {actionError && (
          <p className="appointment-error" role="alert">{t(actionError)}</p>
        )}

        {selectedDate && (
          <div className="professional-agenda-filter">
            <h3>{formatAppointmentDate(selectedDate, locale)}</h3>
            <button type="button" onClick={() => setSelectedDate(null)}>
              {t('professional.appointmentsListTitle')}
            </button>
          </div>
        )}
        {visibleAppointments.length === 0 ? (
          <p className="profile-appointments-empty">
            {selectedDate ? t('professional.noAppointmentsOnDate') : t('profile.noAppointments')}
          </p>
        ) : (
          <div className="profile-appointments-list">
            {visibleAppointments.map((appointment) => {
              const completed = checklist.completedIds.includes(appointment.id)
              return (
                <article
                  className={`profile-appointment-card professional-appointment-card${completed ? ' professional-appointment-done' : ''}`}
                  key={appointment.id}
                >
                  <div className="professional-appointment-top">
                    <strong>
                      {formatAppointmentDate(appointment.appointmentDate, locale)} · {appointment.appointmentTime}
                    </strong>
                    {appointment.status === 'cancelada' ? (
                      <span className="professional-cancelled-status">{t('profile.status.cancelada')}</span>
                    ) : (
                      <label className="professional-checklist-item">
                        <input
                          type="checkbox"
                          checked={completed}
                          onChange={() => toggleAppointment(appointment.id)}
                        />
                        <span>{t(completed ? 'professional.checked' : 'professional.markDone')}</span>
                      </label>
                    )}
                  </div>
                  <span>{appointmentSpecialty(appointment.specialty, t, tv)}</span>
                  <span>
                    {t('profile.appointmentLine', {
                      price: formatBs(appointment.price, locale),
                      status: t(`profile.status.${appointment.status || 'confirmada'}`),
                    })}
                  </span>
                  {appointment.status !== 'cancelada' && Number.isFinite(appointment.commission) && (
                    <span>
                      {t('profile.commissionLine', {
                        commission: formatBs(appointment.commission, locale),
                        receives: formatBs(appointment.lawyerReceives, locale),
                      })}
                    </span>
                  )}
                  {appointment.refundStatus === 'devuelta' && (
                    <span className="professional-refund-line">
                      {t('professional.refundLine', {
                        amount: formatBs(appointment.refundAmount, locale),
                      })}
                    </span>
                  )}
                  {appointment.status !== 'cancelada' && !completed && (
                    <div className="professional-cancel">
                      {cancellingId === appointment.id ? (
                        <>
                          <span>{t('professional.cancelPrompt')}</span>
                          <button type="button" onClick={() => confirmCancellation(appointment.id)}>
                            {t('professional.confirmCancellation')}
                          </button>
                          <button type="button" onClick={() => setCancellingId(null)}>
                            {t('professional.keepAppointment')}
                          </button>
                        </>
                      ) : (
                        <button type="button" onClick={() => setCancellingId(appointment.id)}>
                          {t('professional.cancelAppointment')}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}

        <h2 className="profile-section-title">{t('professional.calendarTitle')}</h2>
        <div className="professional-calendar">
          <div className="professional-calendar-heading">
            <button type="button" onClick={() => changeMonth(-1)} aria-label={t('professional.previousMonth')}>‹</button>
            <strong>
              {new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(calendarMonth)}
            </strong>
            <button type="button" onClick={() => changeMonth(1)} aria-label={t('professional.nextMonth')}>›</button>
          </div>
          <div className="professional-calendar-grid" role="grid">
            {weekdays.map((day, index) => (
              <span className="professional-calendar-weekday" role="columnheader" key={`${day}-${index}`}>
                {day}
              </span>
            ))}
            {monthDays.map(({ date, key, inMonth }) => {
              const count = appointmentsByDate.get(key)?.length ?? 0
              return (
                <button
                  type="button"
                  className={[
                    'professional-calendar-day',
                    key === selectedDate ? 'professional-calendar-day-selected' : '',
                    key === localDateKey(new Date()) ? 'professional-calendar-day-today' : '',
                    !inMonth ? 'professional-calendar-day-outside' : '',
                  ].filter(Boolean).join(' ')}
                  key={key}
                  role="gridcell"
                  aria-pressed={key === selectedDate}
                  aria-label={`${date.toLocaleDateString(locale)}${count ? ` · ${count}` : ''}`}
                  disabled={!inMonth}
                  onClick={() => setSelectedDate((current) => current === key ? null : key)}
                >
                  {date.getDate()}
                  {count > 0 && <span className="professional-calendar-count">{count}</span>}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
