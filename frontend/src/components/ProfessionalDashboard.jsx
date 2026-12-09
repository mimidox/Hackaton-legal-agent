import { useI18n } from '../i18n.jsx'
import { formatBs } from '../utils/format.js'

const weekLabels = ['1–7', '8–14', '15–21', '22–28', '29–31']

function monthOf(value) {
  return typeof value === 'string' ? value.slice(0, 7) : ''
}

function dayOf(value) {
  return Number(value.slice(8, 10))
}

function professionalShare(appointment) {
  if (Number.isFinite(appointment.lawyerReceives)) return appointment.lawyerReceives
  return Math.max(0, appointment.price - (appointment.commission || 0))
}

function getMonthlyData(appointments, monthKey) {
  const weeks = weekLabels.map(() => 0)
  let paidCount = 0
  let refunds = 0
  let netIncome = 0

  appointments.forEach((appointment) => {
    const paidDate = appointment.paidAt || appointment.createdAt
    if (monthOf(paidDate) === monthKey) {
      const share = professionalShare(appointment)
      const weekIndex = Math.min(4, Math.floor((dayOf(paidDate) - 1) / 7))
      weeks[weekIndex] += share
      netIncome += share
      if (appointment.status !== 'cancelada') paidCount += 1
    }

    if (appointment.refundStatus === 'devuelta' && monthOf(appointment.refundedAt) === monthKey) {
      const refundShare = Number.isFinite(appointment.refundedProfessionalAmount)
        ? appointment.refundedProfessionalAmount
        : professionalShare(appointment)
      const weekIndex = Math.min(4, Math.floor((dayOf(appointment.refundedAt) - 1) / 7))
      weeks[weekIndex] -= refundShare
      netIncome -= refundShare
      refunds += Number.isFinite(appointment.refundAmount) ? appointment.refundAmount : appointment.price
    }
  })

  return { weeks, paidCount, refunds, netIncome }
}

export default function ProfessionalDashboard({ appointments = [] }) {
  const { t, locale } = useI18n()
  const now = new Date()
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(now)
  const { weeks, paidCount, refunds, netIncome } = getMonthlyData(appointments, monthKey)
  const maxAmount = Math.max(1, ...weeks.map(Math.abs))

  return (
    <section className="professional-dashboard" aria-labelledby="professional-dashboard-title">
      <div className="professional-dashboard-heading">
        <div>
          <h2 id="professional-dashboard-title">{t('professional.dashboardTitle')}</h2>
          <p>{monthLabel}</p>
        </div>
      </div>

      <div className="professional-dashboard-stats">
        <article>
          <strong>{formatBs(netIncome, locale)}</strong>
          <span>{t('professional.netEarnings')}</span>
        </article>
        <article>
          <strong>{paidCount}</strong>
          <span>{t('professional.paidCount')}</span>
        </article>
        <article>
          <strong>{formatBs(refunds, locale)}</strong>
          <span>{t('professional.refunds')}</span>
        </article>
      </div>

      <div className="professional-chart-card">
        <h3>{t('professional.monthlyPaidAppointments')}</h3>
        <div className="professional-revenue-chart" role="img" aria-label={t('professional.chartDescription', { month: monthLabel })}>
          {weeks.map((amount, index) => {
            const height = `${Math.max(2, Math.abs(amount) / maxAmount * 44)}px`
            return (
              <div className="professional-chart-week" key={weekLabels[index]}>
                <span className="professional-chart-amount">{formatBs(amount, locale)}</span>
                <div className="professional-chart-column">
                  <span className={`professional-chart-bar${amount < 0 ? ' professional-chart-bar-negative' : ''}`} style={{ height }} />
                </div>
                <span className="professional-chart-label">{weekLabels[index]}</span>
              </div>
            )
          })}
        </div>
        <p>{t('professional.refundNote')}</p>
      </div>
    </section>
  )
}
