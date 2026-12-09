import { useState } from 'react'
import { LanguageSwitcher, useI18n } from '../i18n.jsx'
import { appointmentSpecialty, lawyerSpecialty } from '../data/lawyers.js'
import { formatAppointmentDate, formatBs } from '../utils/format.js'
import Avatar from './Avatar.jsx'
import InfoScreen from './InfoScreen.jsx'
import LawyerPanel from './LawyerPanel.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import UserPortal from './UserPortal.jsx'

function average(values) {
  if (values.length === 0) return null
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

function BackButton({ onClick }) {
  const { t } = useI18n()
  return (
    <button className="lawyer-back-button" type="button" onClick={onClick}>
      {t('common.backToProfile')}
    </button>
  )
}

export default function ProfileScreen({
  lawyers = [],
  registeredLawyers = [],
  favoriteIds = [],
  matches,
  luluQuestions = 0,
  appointments = [],
  appointmentsError = '',
  user,
  role = 'common',
  usage = { questions: 0, matches: 0 },
  logoutError = '',
  onOpenLawyer,
  onOpenDirectory,
  onRemoveFavorite,
  onRegisteredChange,
  onGoToExplore,
  onClearAllData,
  onLogout,
  onCancelAppointment,
  onRescheduleAppointment,
  onRequestRefund,
  onCompleteAppointment,
  onDeleteAccount,
  onProfileChange,
  onRestoreBackup,
}) {
  const { t, tv, locale } = useI18n()
  const [view, setView] = useState('main')
  const favorites = favoriteIds
    .map((id) => lawyers.find((lawyer) => lawyer.id === id))
    .filter(Boolean)

  // Estadísticas calculadas con los datos reales de la app.
  const averagePrice = average(lawyers.map((l) => l.priceAmount))
  // Los abogados nuevos no tienen calificación: no cuentan para el promedio.
  const averageRating = average(lawyers.filter((l) => l.rating > 0).map((l) => l.rating))

  const stats = [
    { label: 'profile.stat.matches', value: matches },
    { label: 'profile.stat.favorites', value: favorites.length },
    { label: 'profile.stat.appointments', value: appointments.length },
    { label: 'profile.stat.avgPrice', value: averagePrice === null ? '—' : formatBs(Math.round(averagePrice), locale) },
    { label: 'profile.stat.avgRating', value: averageRating === null ? '—' : `⭐ ${averageRating.toFixed(1)}` },
    { label: 'profile.stat.luluQuestions', value: luluQuestions },
  ]

  const back = () => setView('main')

  if (view === 'panel') {
    return (
      <div className="profile-screen">
        <LawyerPanel
          lawyers={lawyers}
          registeredLawyers={registeredLawyers}
          onRegisteredChange={onRegisteredChange}
          onClose={back}
          onGoToExplore={onGoToExplore}
        />
      </div>
    )
  }

  if (view === 'privacidad' || view === 'ayuda') {
    return (
      <div className="profile-screen">
        <InfoScreen view={view} onBack={back} onClearAllData={onClearAllData} />
      </div>
    )
  }

  if (view === 'citas') {
    return (
      <div className="profile-screen">
        <BackButton onClick={back} />
        <section className="profile-appointments">
          <h2 className="profile-section-title">{t('profile.appointmentsTitle')}</h2>
          {appointmentsError && (
            <p className="appointment-error" role="alert">{tv(appointmentsError)}</p>
          )}
          {appointments.length === 0 ? (
            <p className="profile-appointments-empty">{t('profile.noAppointments')}</p>
          ) : (
            <div className="profile-appointments-list">
              {appointments.map((appointment) => (
                <article className="profile-appointment-card" key={appointment.id}>
                  <strong>{appointment.lawyerName}</strong>
                  <span>{appointmentSpecialty(appointment.specialty, t, tv)}</span>
                  <span>
                    {formatAppointmentDate(appointment.appointmentDate, locale)} · {appointment.appointmentTime}
                  </span>
                  <span>
                    {t('profile.appointmentLine', {
                      price: formatBs(appointment.price, locale),
                      status: t(`profile.status.${appointment.status || 'confirmada'}`),
                    })}
                  </span>
                  {Number.isFinite(appointment.commission) && (
                    <span>
                      {t('profile.commissionLine', {
                        commission: formatBs(appointment.commission, locale),
                        receives: formatBs(appointment.lawyerReceives, locale),
                      })}
                    </span>
                  )}
                  <span>{t('success.code', { code: appointment.confirmationCode || appointment.id })}</span>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  if (view === 'guardados') {
    return (
      <div className="profile-screen">
        <BackButton onClick={back} />
        <section className="profile-appointments">
          <h2 className="profile-section-title">{t('profile.savedTitle')}</h2>
          {favorites.length === 0 ? (
            <p className="profile-appointments-empty">{t('profile.noSaved')}</p>
          ) : (
            <div className="profile-appointments-list">
              {favorites.map((lawyer) => (
                <div className="profile-favorite" key={lawyer.id}>
                  <button
                    type="button"
                    className="profile-favorite-main"
                    onClick={() => onOpenLawyer?.(lawyer.id)}
                  >
                    <Avatar lawyer={lawyer} size={36} />
                    <span>
                      <strong>{lawyer.name}</strong>
                      <small>{lawyerSpecialty(lawyer, t)} · {formatBs(lawyer.priceAmount, locale)}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="profile-favorite-remove"
                    onClick={() => onRemoveFavorite?.(lawyer.id)}
                    aria-label={t('profile.removeSaved', { name: lawyer.name })}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  if (role === 'admin') {
    return (
      <AdminDashboard
        user={user}
        usage={{ ...usage, matches }}
        appointments={appointments}
        lawyers={lawyers}
        registeredLawyers={registeredLawyers}
        onRegisteredChange={onRegisteredChange}
        onCancelAppointment={onCancelAppointment}
        onRestoreBackup={onRestoreBackup}
        onLogout={onLogout}
        logoutError={logoutError}
      />
    )
  }

  if (role === 'common') {
    return (
      <UserPortal
        user={user}
        lawyers={lawyers}
        favoriteIds={favoriteIds}
        appointments={appointments}
        appointmentsError={appointmentsError}
        onRemoveFavorite={onRemoveFavorite}
        onOpenLawyer={onOpenLawyer}
        onOpenDirectory={onOpenDirectory}
        onLogout={onLogout}
        onProfileChange={onProfileChange}
        onCancelAppointment={onCancelAppointment}
        onRescheduleAppointment={onRescheduleAppointment}
        onRequestRefund={onRequestRefund}
        onCompleteAppointment={onCompleteAppointment}
        onDeleteAccount={onDeleteAccount}
        logoutError={logoutError}
      />
    )
  }

  const menu = [
    { key: 'citas', count: appointments.length },
    ...(role === 'professional'
      ? [{ key: 'panel' }]
      : [{ key: 'guardados', count: favorites.length }]),
    { key: 'privacidad' },
    { key: 'ayuda' },
  ]

  return (
    <div className="profile-screen">
      <div className="profile-header">
        <div className="profile-avatar">{role === 'professional' ? '⚖️' : '🙂'}</div>
        <p className="profile-name">{user?.name || t('profile.userName')}</p>
        <p className="profile-email">{user?.email || t('profile.userNote')}</p>
      </div>
      {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}

      {role === 'professional' && (
        <section className="professional-home">
          <div>
            <strong>{t('professional.agendaTitle')}</strong>
            <span>{t('professional.agendaCount', { count: appointments.length })}</span>
          </div>
          <button type="button" onClick={() => setView('citas')}>{t('professional.openAgenda')}</button>
        </section>
      )}

      <div className="profile-stats">
        {stats.map((stat) => (
          <div className="profile-stat" key={stat.label}>
            <span className="profile-stat-value">{stat.value}</span>
            <span className="profile-stat-label">{t(stat.label)}</span>
          </div>
        ))}
      </div>

      {appointmentsError && (
        <p className="appointment-error" role="alert">{tv(appointmentsError)}</p>
      )}

      <div className="profile-menu">
        {menu.map((item) => (
          <button key={item.key} type="button" className="profile-menu-item" onClick={() => setView(item.key)}>
            <span>{t(`profile.menu.${item.key}`)}</span>
            <span className="profile-menu-arrow">
              {item.count !== undefined && <span className="profile-menu-count">{item.count}</span>} ›
            </span>
          </button>
        ))}
      </div>

      <div className="profile-section">
        <p className="profile-section-title">{t('profile.language')}</p>
        <LanguageSwitcher />
      </div>

      <p className="profile-demo-note">{t('profile.demoNote')}</p>
      <button className="auth-switch profile-logout" type="button" onClick={onLogout}>{t('auth.logout')}</button>
    </div>
  )
}
