import { useMemo, useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { appointmentSpecialty, lawyerLanguages, lawyerSpecialty, lawyerTags, specialties } from '../data/lawyers.js'
import { getRegistryRecord, verifyInRegistry } from '../data/sraRegistry.js'
import { COMMISSION_RATE, formatAppointmentDate, formatBs, splitPayment, toLocalDateString } from '../utils/format.js'
import FakeQR from './FakeQR.jsx'
import Avatar from './Avatar.jsx'
import VerifiedBadge from './VerifiedBadge.jsx'

// label: clave de traducción
const paymentMethods = [
  { key: 'qr', label: 'payment.method.qr', icon: '▦' },
  { key: 'tarjeta', label: 'payment.method.tarjeta', icon: '💳' },
]

const commissionPercent = `${Math.round(COMMISSION_RATE * 100)} %`

// Desglose del pago: el usuario paga solo el precio publicado.
// La comisión sale de ese monto, no se suma al total.
function PaymentBreakdown({ appointment }) {
  const { t, locale } = useI18n()
  return (
    <dl className="payment-breakdown">
      <div>
        <dt>{t('receipt.price')}</dt>
        <dd>{formatBs(appointment.price, locale)}</dd>
      </div>
      <div className="payment-breakdown-sub">
        <dt>{t('receipt.commission', { percent: commissionPercent })}</dt>
        <dd>− {formatBs(appointment.commission, locale)}</dd>
      </div>
      <div className="payment-breakdown-sub">
        <dt>{t('receipt.lawyerReceives')}</dt>
        <dd>{formatBs(appointment.lawyerReceives, locale)}</dd>
      </div>
      <div className="payment-breakdown-total">
        <dt>{t('receipt.youPay')}</dt>
        <dd>{formatBs(appointment.price, locale)}</dd>
      </div>
    </dl>
  )
}

const PRICE_MIN = 100
const PRICE_MAX = 600 // en el máximo, el filtro no limita el precio

function currentLocalTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export default function LawyersScreen({
  lawyers,
  appointments = [],
  onSaveAppointment,
  initialArea = null,
  initialLawyerId = null,
}) {
  const { t, tv, locale } = useI18n()
  const initialLawyer = lawyers.find((l) => l.id === initialLawyerId) ?? null
  const [step, setStep] = useState(initialLawyer ? 'profile' : 'list')
  const [area, setArea] = useState(initialArea)
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX)
  const [language, setLanguage] = useState('')
  const [onlyFirstFree, setOnlyFirstFree] = useState(false)
  const [availability, setAvailability] = useState('all')
  const [selectedLawyer, setSelectedLawyer] = useState(initialLawyer)
  const [recheck, setRecheck] = useState({ status: 'idle' })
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

  const visibleLawyers = useMemo(
    () =>
      lawyers.filter(
        (l) =>
          (!area || l.specialtyKeys.includes(area)) &&
          (maxPrice >= PRICE_MAX || l.priceAmount <= maxPrice) &&
          (!language || l.languages.includes(language)) &&
          (!onlyFirstFree || l.firstFree) &&
          (availability === 'all' || (l.availabilityDays ?? [1, 2, 3, 4, 5]).some((day) => (
            availability === 'weekdays' ? day >= 1 && day <= 5 : day === 0 || day === 6
          ))),
      ),
    [lawyers, area, maxPrice, language, onlyFirstFree, availability],
  )
  const hasFilters = Boolean(area || language || onlyFirstFree || maxPrice < PRICE_MAX || availability !== 'all')

  function clearFilters() {
    setArea(null)
    setMaxPrice(PRICE_MAX)
    setLanguage('')
    setOnlyFirstFree(false)
    setAvailability('all')
  }

  function openLawyer(lawyer) {
    setSelectedLawyer(lawyer)
    setRecheck({ status: 'idle' })
    setError('')
    setStep('profile')
  }

  async function verifyAgain() {
    setRecheck({ status: 'loading' })
    const result = await verifyInRegistry({ matricula: selectedLawyer.matricula })
    setRecheck({ status: result.ok ? 'ok' : 'fail', result })
  }

  function continueToPayment(event) {
    event.preventDefault()
    setError('')

    if (!appointmentDate || !appointmentTime) {
      setError(t('appointment.error.missing'))
      return
    }

    const today = toLocalDateString(new Date())
    if (appointmentDate < today) {
      setError(t('appointment.error.pastDate'))
      return
    }
    if (appointmentDate === today && appointmentTime <= currentLocalTime()) {
      setError(t('appointment.error.pastTime', { time: currentLocalTime() }))
      return
    }

    const price = selectedLawyer.priceAmount
    if (!Number.isFinite(price)) {
      setError(t('appointment.error.price'))
      return
    }

    const weekday = new Date(`${appointmentDate}T12:00:00`).getDay()
    if (!(selectedLawyer.availabilityDays ?? [1, 2, 3, 4, 5]).includes(weekday)) {
      setError(t('appointment.error.unavailableDay'))
      return
    }
    if (appointments.some((appointment) => (
      appointment.lawyerId === selectedLawyer.id
      && appointment.appointmentDate === appointmentDate
      && appointment.appointmentTime === appointmentTime
      && appointment.status !== 'cancelada'
    ))) {
      setError(t('appointment.error.slotTaken'))
      return
    }

    const confirmationCode = `AL-${Date.now().toString(36).toUpperCase()}`
    const { commission, lawyerReceives } = splitPayment(price)
    setPendingAppointment({
      id: confirmationCode,
      confirmationCode,
      lawyerId: selectedLawyer.id,
      lawyerName: selectedLawyer.name,
      // clave de traducción, o las áreas para los perfiles registrados (se arma al mostrar)
      specialty: selectedLawyer.specialtyKey ?? `areas:${selectedLawyer.specialtyKeys.join(',')}`,
      appointmentDate,
      appointmentTime,
      price,
      commission,
      lawyerReceives,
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
      paidAt: new Date().toISOString(),
    }

    try {
      onSaveAppointment(appointment)
      setConfirmedAppointment(appointment)
      setStep('success')
    } catch (saveError) {
      setError(t('appointment.error.save', { message: saveError.message }))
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
          <h2 className="lawyers-title">{t('lawyers.heading')}</h2>
          <p>{t('lawyers.headingNote')}</p>
        </div>

        <div className="lawyer-filters">
          <div className="filter-chips" role="group" aria-label={t('lawyers.filter.specialty')}>
            <button
              type="button"
              className={`filter-chip${!area ? ' filter-chip-active' : ''}`}
              aria-pressed={!area}
              onClick={() => setArea(null)}
            >
              {t('specialty.all')}
            </button>
            {specialties.map((s) => (
              <button
                key={s.key}
                type="button"
                className={`filter-chip${area === s.key ? ' filter-chip-active' : ''}`}
                aria-pressed={area === s.key}
                onClick={() => setArea(area === s.key ? null : s.key)}
              >
                {t(`specialty.${s.key}`)}
              </button>
            ))}
          </div>

          <label className="filter-price">
            <span>
              {t('lawyers.filter.maxPrice')} <strong>{maxPrice >= PRICE_MAX ? t('lawyers.filter.noLimit') : formatBs(maxPrice, locale)}</strong>
            </span>
            <input
              type="range"
              min={PRICE_MIN}
              max={PRICE_MAX}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
          </label>

          <div className="filter-row">
            <select
              className="filter-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('lawyers.filter.language')}
            >
              <option value="">{t('lawyers.filter.anyLanguage')}</option>
              {lawyerLanguages.map((lang) => (
                <option key={lang} value={lang}>{t(`language.${lang}`)}</option>
              ))}
            </select>
            <label className="filter-check">
              <input
                type="checkbox"
                checked={onlyFirstFree}
                onChange={(e) => setOnlyFirstFree(e.target.checked)}
              />
              {t('tag.firstFree')}
            </label>
            <select
              className="filter-select"
              value={availability}
              onChange={(event) => setAvailability(event.target.value)}
              aria-label={t('lawyers.filter.availability')}
            >
              <option value="all">{t('lawyers.filter.anyAvailability')}</option>
              <option value="weekdays">{t('lawyers.filter.weekdayAvailability')}</option>
              <option value="weekends">{t('lawyers.filter.weekendAvailability')}</option>
            </select>
          </div>

          <div className="filter-summary">
            <span>
              {t('lawyers.results', { count: visibleLawyers.length })}
            </span>
            {hasFilters && (
              <button type="button" className="filter-clear" onClick={clearFilters}>
                {t('lawyers.clearFilters')}
              </button>
            )}
          </div>
        </div>

        {visibleLawyers.length === 0 && (
          <div className="lawyers-empty">
            <p>{t('lawyers.empty')}</p>
            <button type="button" className="filter-clear" onClick={clearFilters}>
              {t('lawyers.clearFilters')}
            </button>
          </div>
        )}

        <div className="lawyers-list">
          {visibleLawyers.map((lawyer) => (
            <article className="lawyer-list-card" key={lawyer.id}>
              <Avatar lawyer={lawyer} size={48} className="lawyer-list-avatar" />
              <div className="lawyer-list-info">
                <div className="lawyer-list-name-row">
                  <h3>{lawyer.name}</h3>
                  {lawyer.isNew && <span className="tag-new">{t('card.new')}</span>}
                  {lawyer.matricula && (
                    <span className="lawyer-list-verified" title={t('verified.tooltip')}>{t('verified.short')}</span>
                  )}
                </div>
                <p>{lawyerSpecialty(lawyer, t)}</p>
                <div className="lawyer-list-meta">
                  <span>{t('card.perSession', { price: formatBs(lawyer.priceAmount, locale) })}</span>
                  <span>{lawyer.rating > 0 ? `⭐ ${lawyer.rating}` : t('lawyers.noRatings')}</span>
                  {lawyer.firstFree && <span>{t('lawyers.firstFreeShort')}</span>}
                </div>
                <button
                  className="lawyer-profile-button"
                  type="button"
                  onClick={() => openLawyer(lawyer)}
                >
                  {t('lawyers.viewProfile')}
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
          {step === 'success' ? t('lawyerProfile.back') : t('payment.backToProfile')}
        </button>

        {step === 'payment' ? (
          <>
            <div className="appointment-heading">
              <span className="appointment-step">{t('payment.step')}</span>
              <h2>{t('payment.title')}</h2>
              <p>{t('payment.note')}</p>
            </div>

            <div className="appointment-summary">
              <p className="appointment-summary-title">{t('payment.summaryTitle')}</p>
              <strong>{appointment.lawyerName}</strong>
              <span>{appointmentSpecialty(appointment.specialty, t, tv)}</span>
              <span>{formatAppointmentDate(appointment.appointmentDate, locale)} · {appointment.appointmentTime}</span>
              <PaymentBreakdown appointment={appointment} />
            </div>

            <fieldset className="payment-methods">
              <legend>{t('payment.methodsLegend')}</legend>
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
                  <span>{t(method.label)}</span>
                </label>
              ))}
            </fieldset>

            {paymentMethod === 'qr' && <FakeQR code={appointment.confirmationCode} />}
            {paymentMethod === 'tarjeta' && (
              <p className="payment-note">{t('payment.cardNote')}</p>
            )}

            {error && <p className="appointment-error" role="alert">{error}</p>}
            <button className="appointment-primary-button" type="button" onClick={confirmPayment}>
              {t('payment.confirm')}
            </button>
          </>
        ) : (
          <div className="appointment-success">
            <div className="appointment-success-icon" aria-hidden="true">✓</div>
            <span className="appointment-step">{t('success.step')}</span>
            <h2>{t('success.title')}</h2>
            <p>{t('success.text', { lawyer: appointment.lawyerName })}</p>
            <div className="appointment-summary">
              <strong>{formatAppointmentDate(appointment.appointmentDate, locale)} · {appointment.appointmentTime}</strong>
              <span>{t('success.code', { code: appointment.confirmationCode })}</span>
              <PaymentBreakdown appointment={appointment} />
            </div>
            <button className="appointment-primary-button" type="button" onClick={returnToLawyerList}>
              {t('success.back')}
            </button>
          </div>
        )}
      </section>
    )
  }

  // Departamento y año se leen del registro simulado al abrir el perfil;
  // "Volver a verificar" solo muestra la consulta en vivo.
  const registry = (recheck.status === 'ok' ? recheck.result.registro : null)
    ?? getRegistryRecord(selectedLawyer.matricula)
  const departamento = registry?.departamento ?? selectedLawyer.departamento
  const desde = registry?.desde

  return (
    <section className="appointment-screen">
      <button className="lawyer-back-button" type="button" onClick={returnToLawyerList}>
        {t('lawyerProfile.back')}
      </button>

      <div className="lawyer-profile-card">
        <Avatar lawyer={selectedLawyer} size={76} className="lawyer-profile-avatar" />
        <div className="lawyer-profile-badges">
          {selectedLawyer.matricula && <VerifiedBadge className="lawyer-verified" />}
          {selectedLawyer.isNew && <span className="tag-new">{t('card.new')}</span>}
        </div>
        <h2>{selectedLawyer.name}</h2>
        <p className="lawyer-profile-specialty">{lawyerSpecialty(selectedLawyer, t)}</p>

        <div className="lawyer-price-box">
          <strong>{formatBs(selectedLawyer.priceAmount, locale)}</strong>
          <span>{t('lawyerProfile.priceNote')}</span>
          {selectedLawyer.firstFree && <span className="lawyer-price-free">{t('tag.firstFree')}</span>}
        </div>

        <dl className="lawyer-registry">
          <div>
            <dt>{t('lawyerProfile.matricula')}</dt>
            <dd>{selectedLawyer.matricula}</dd>
          </div>
          <div>
            <dt>{t('lawyerProfile.status')}</dt>
            <dd className="lawyer-registry-ok">{t('lawyerProfile.enabled')}</dd>
          </div>
          {departamento && (
            <div>
              <dt>{t('lawyerProfile.department')}</dt>
              <dd>{departamento}</dd>
            </div>
          )}
          {desde && (
            <div>
              <dt>{t('lawyerProfile.since')}</dt>
              <dd>{desde}</dd>
            </div>
          )}
        </dl>

        <button
          type="button"
          className="lawyer-recheck-button"
          onClick={verifyAgain}
          disabled={recheck.status === 'loading'}
        >
          {recheck.status === 'loading' ? t('lawyerProfile.checking') : t('lawyerProfile.recheck')}
        </button>
        {recheck.status === 'ok' && (
          <p className="lawyer-recheck lawyer-recheck-ok" role="status">
            {t('lawyerProfile.recheckOk', { department: recheck.result.registro.departamento, since: recheck.result.registro.desde })}
          </p>
        )}
        {recheck.status === 'fail' && (
          <p className="lawyer-recheck lawyer-recheck-fail" role="alert">
            ✗ {t(`registry.${recheck.result.motivo}`)}
          </p>
        )}

        <div className="lawyer-profile-stats">
          <span>{selectedLawyer.rating > 0 ? `⭐ ${selectedLawyer.rating}` : t('lawyers.noRatings')}</span>
          <span>{t('lawyerProfile.cases', { count: selectedLawyer.casesCount })}</span>
          <span>{t(`modality.${selectedLawyer.modality}`)}</span>
        </div>
        <p className="lawyer-profile-availability">
          {t('lawyerProfile.availability')}: {(selectedLawyer.availabilityDays ?? [1, 2, 3, 4, 5])
            .map((day) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7 + day)))
            .join(', ')}
        </p>
        {selectedLawyer.description && (
          <p className="lawyer-profile-description">{selectedLawyer.description}</p>
        )}
        <div className="lawyer-profile-tags">
          {selectedLawyer.languages.map((lang) => <span className="tag" key={lang}>{t(`language.${lang}`)}</span>)}
          {lawyerTags(selectedLawyer)
            .filter((tag) => !selectedLawyer.languages.some((lang) => tag === `language.${lang}`))
            .map((tag) => <span className="tag" key={tag}>{t(tag)}</span>)}
        </div>
      </div>

      <form className="appointment-form" onSubmit={continueToPayment}>
        <h3>{t('appointment.title')}</h3>
        <p>{t('appointment.note')}</p>
        <label>
          {t('appointment.date')}
          <input
            type="date"
            min={toLocalDateString(new Date())}
            value={appointmentDate}
            onChange={(event) => setAppointmentDate(event.target.value)}
            required
          />
        </label>
        <label>
          {t('appointment.time')}
          <input
            type="time"
            value={appointmentTime}
            onChange={(event) => setAppointmentTime(event.target.value)}
            required
          />
        </label>
        {error && <p className="appointment-error" role="alert">{error}</p>}
        <button className="appointment-primary-button" type="submit">
          {t('appointment.continue')}
        </button>
      </form>
    </section>
  )
}
