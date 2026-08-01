export default function Header({ theme, onToggleTheme, title, subtitle }) {
  return (
    <header className="header">
      <div className="header-top">
        <div className="logo">
          <span className="logo-emoji">⚖️</span>
          <span className="logo-text">{title || 'ama llulla'}</span>
        </div>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label="cambiar tema"
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
      </div>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  )
}