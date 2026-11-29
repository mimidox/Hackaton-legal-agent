import { useState } from 'react'

const languages = ['español', 'quechua', 'aymara', 'inglés']

function formatAppointmentDate(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es-BO', { dateStyle: 'long' }).format(
    new Date(year, month - 1, day, 12),
  )
}

export default function ProfileScreen({ matches, appointments = [], appointmentsError = '' }) {
  const [language, setLanguage] = useState('español')

  return (
    <div className="profile-screen">
      <div className="profile-header">
        <div className="profile-avatar">🙂</div>
        <p className="profile-name">usuario demo</p>
        <p className="profile-email">demo@amallulla.bo</p>
        <span
          className="badge-verified"
          title="Verificación estatal: usuario con identidad validada contra el Registro Público del Ministerio de Justicia de Bolivia (D.S. N° 100)"
          style={{ display: 'inline-block', marginTop: '6px', fontSize: '15px', background: '#eef7ed', padding: '2px 10px', borderRadius: '7px', border: '1px solid #92c89e' }}
        >
          <span role="img" aria-label="verificación estatal">✅</span> verificación estatal
        </span>
      </div>

      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat-value">{matches}</span>
          <span className="profile-stat-label">matches</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat-value">bs. 360</span>
          <span className="profile-stat-label">tarifa promedio</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat-value">4.8</span>
          <span className="profile-stat-label">calificación promedio</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat-value">3</span>
          <span className="profile-stat-label">consultas a lulu</span>
        </div>
        <div className="profile-stat">
          <span className="profile-stat-value">2</span>
          <span className="profile-stat-label">favoritos</span>
        </div>
      </div>

      <section className="profile-appointments">
        <h2 className="profile-section-title">mis citas guardadas</h2>
        {appointmentsError && (
          <p className="appointment-error" role="alert">{appointmentsError}</p>
        )}
        {appointments.length === 0 ? (
          <p className="profile-appointments-empty">Todavía no tienes citas guardadas.</p>
        ) : (
          <div className="profile-appointments-list">
            {appointments.map((appointment) => (
              <article className="profile-appointment-card" key={appointment.id}>
                <strong>{appointment.lawyerName}</strong>
                <span>{appointment.specialty}</span>
                <span>
                  {formatAppointmentDate(appointment.appointmentDate)} · {appointment.appointmentTime}
                </span>
                <span>Bs. {appointment.price} · {appointment.status || 'confirmada'}</span>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="profile-section">
        <p className="profile-section-title">idioma de lulu</p>
        <div className="profile-languages">
          {languages.map((lang) => (
            <button
              key={lang}
              className={`profile-lang${language === lang ? ' profile-lang-active' : ''}`}
              onClick={() => setLanguage(lang)}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <div className="profile-section">
        <p className="profile-section-title">tags de accesibilidad</p>
        <div className="profile-tags">
          <span className="tag">quechua</span>
          <span className="tag">aymara</span>
          <span className="tag">inglés</span>
          <span className="tag">primera consulta gratis</span>
          <span className="tag">online</span>
          <span className="tag">presencial</span>
        </div>
      </div>

      <div className="profile-menu">
        <button className="profile-menu-item">
          <span>💼 mis abogados guardados</span>
          <span className="profile-menu-arrow">›</span>
        </button>
        <button className="profile-menu-item">
          <span>💬 historial con lulu</span>
          <span className="profile-menu-arrow">›</span>
        </button>
        <button className="profile-menu-item">
          <span>🛡️ verificación de identidad</span>
          <span className="profile-menu-arrow">›</span>
        </button>
        <button className="profile-menu-item">
          <span>⚙️ ajustes de la cuenta</span>
          <span className="profile-menu-arrow">›</span>
        </button>
      </div>

      <button className="profile-logout">cerrar sesión</button>
    </div>
  )
}