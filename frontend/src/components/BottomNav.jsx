const items = [
  { key: 'explorar', icon: '🔍', label: 'explorar' },
  { key: 'abogados', icon: '⚖️', label: 'abogados' },
  { key: 'lulu', icon: '💬', label: 'lulu' },
  { key: 'mapa', icon: '📍', label: 'mapa' },
  { key: 'perfil', icon: '👤', label: 'perfil' },
]

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="bottom-nav">
      {items.map((item) => (
        <button
          key={item.key}
          className={`nav-item${active === item.key ? ' nav-active' : ''}`}
          onClick={() => onChange(item.key)}
        >
          <span className="nav-icon">{item.icon}</span>
          <span className="nav-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
