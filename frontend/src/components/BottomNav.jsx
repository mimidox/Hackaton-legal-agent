import { useI18n } from '../i18n.jsx'

const items = [
  { key: 'explorar', icon: '🔍' },
  { key: 'abogados', icon: '⚖️' },
  { key: 'lulu', icon: '💬' },
  { key: 'mapa', icon: '📍' },
  { key: 'perfil', icon: '👤' },
]

export default function BottomNav({ active, onChange, role }) {
  const { t } = useI18n()
  const visibleItems = role === 'professional'
    ? items.filter((item) => ['abogados', 'lulu', 'mapa', 'perfil'].includes(item.key))
    : items
  return (
    <nav className="bottom-nav">
      {visibleItems.map((item) => (
        <button
          key={item.key}
          className={`nav-item${active === item.key ? ' nav-active' : ''}`}
          onClick={() => onChange(item.key)}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{t(`nav.${item.key}`)}</span>
        </button>
      ))}
    </nav>
  )
}
