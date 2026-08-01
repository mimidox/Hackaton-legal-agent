import { useState } from 'react'

const languages = ['español', 'quechua', 'aymara', 'inglés']

export default function ProfileScreen({ matches }) {
  const [language, setLanguage] = useState('español')

  return (
    <div className="profile-screen">
      <div className="profile-header">
        <div className="profile-avatar">🙂</div>
        <p className="profile-name">usuario demo</p>
        <p className="profile-email">demo@amallulla.bo</p>
      </div>

      <div className="profile-stats">
        <div className="profile-stat">
          <span className="profile-stat-value">{matches}</span>
          <span className="profile-stat-label">matches</span>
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