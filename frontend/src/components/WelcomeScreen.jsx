import luluIcon from '../assets/lulu-icon.png'
import { languageOptions, useI18n } from '../i18n.jsx'

// Primera vez que se abre la app: elegir idioma (función 1 de la figura 1.1).
export default function WelcomeScreen({ onDone }) {
  const { setLanguage, t } = useI18n()

  function choose(key) {
    setLanguage(key)
    try {
      // I18nProvider solo guarda cuando el idioma cambia: si eligen español
      // (el valor por defecto) lo guardamos aquí para no volver a preguntar.
      window.localStorage.setItem('ama-llulla-language', key)
    } catch {
      // sin almacenamiento: se volverá a preguntar en la próxima visita
    }
    onDone()
  }

  return (
    <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-card">
        <img className="welcome-icon" src={luluIcon} alt="" />
        <h1 id="welcome-title">{t('welcome.title')}</h1>
        <p className="welcome-tagline">{t('welcome.tagline')}</p>
        <p className="welcome-ask">{t('welcome.ask')}</p>
        <div className="welcome-languages">
          {languageOptions.map((option) => (
            <button key={option.key} type="button" className="welcome-lang" onClick={() => choose(option.key)}>
              <strong>{t(`lang.option.${option.key}`)}</strong>
              <span>{t(`welcome.greeting.${option.key}`)}</span>
            </button>
          ))}
        </div>
        <p className="welcome-note">{t('welcome.note')}</p>
      </div>
    </div>
  )
}
