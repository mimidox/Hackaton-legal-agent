import { useI18n } from '../i18n.jsx'

export default function Header({ theme, onToggleTheme, title, subtitle }) {
  const { t } = useI18n()
  return (
    <header className="header">
      <div className="header-top">
        <div className="logo">
          <span className="logo-emoji">⚖️</span>
          <span className="logo-text">{title || t('screen.explorar.title')}</span>
        </div>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={t('header.toggleTheme')}
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  )
}
