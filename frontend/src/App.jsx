import { useMemo, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import CardStack from './components/CardStack.jsx'
import ActionButtons from './components/ActionButtons.jsx'
import BottomNav from './components/BottomNav.jsx'
import EmptyState from './components/EmptyState.jsx'
import MapView from './components/MapView.jsx'
import LuluScreen from './components/LuluScreen.jsx'
import LawyersScreen from './components/LawyersScreen.jsx'
import ProfileScreen from './components/ProfileScreen.jsx'
import { lawyers } from './data/lawyers.js'
import { readSavedAppointments, saveAppointment } from './data/appointments.js'

const screenCopy = {
  explorar: { title: 'ama llulla', subtitle: 'encuentra tu abogado ideal' },
  abogados: { title: 'abogados', subtitle: 'perfiles y citas' },
  lulu: { title: 'lulu', subtitle: 'tu asistente legal' },
  mapa: { title: 'cerca de ti', subtitle: 'tribunales, notarías y abogados' },
  perfil: { title: 'mi perfil', subtitle: null },
}

export default function App() {
  const [theme, setTheme] = useState('light')
  const [deck, setDeck] = useState(lawyers)
  const [matches, setMatches] = useState(0)
  const [activeNav, setActiveNav] = useState('explorar')
  const [savedAppointments, setSavedAppointments] = useState(readSavedAppointments)
  const stackRef = useRef(null)

  const isEmpty = deck.length === 0

  function handleSwipe(id, direction) {
    setDeck((current) => current.filter((lawyer) => lawyer.id !== id))
    if (direction === 'right' || direction === 'up') {
      setMatches((m) => m + 1)
    }
  }

  function handleReset() {
    setDeck(lawyers)
    setMatches(0)
  }

  function toggleTheme() {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }

  function handleSaveAppointment(appointment) {
    const appointments = saveAppointment(appointment, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  const matchLabel = useMemo(() => {
    if (matches === 0) return null
    return `${matches} match${matches === 1 ? '' : 'es'}`
  }, [matches])

  const copy = screenCopy[activeNav]

  return (
    <div className={`app-shell ${theme}`}>
      <div className="phone">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          title={copy.title}
          subtitle={copy.subtitle}
        />

        {activeNav === 'explorar' && matchLabel && (
          <div className="match-pill">✓ {matchLabel}</div>
        )}

        <main className="deck-area">
          {activeNav === 'explorar' &&
            (isEmpty ? (
              <EmptyState onReset={handleReset} />
            ) : (
              <CardStack ref={stackRef} deck={deck} onSwipe={handleSwipe} />
            ))}

          {activeNav === 'abogados' && (
            <LawyersScreen onSaveAppointment={handleSaveAppointment} />
          )}
          {activeNav === 'lulu' && <LuluScreen />}
          {activeNav === 'mapa' && <MapView />}
          {activeNav === 'perfil' && (
            <ProfileScreen
              matches={matches}
              appointments={savedAppointments.appointments}
              appointmentsError={savedAppointments.error}
            />
          )}
        </main>

        {activeNav === 'explorar' && (
          <ActionButtons
            disabled={isEmpty}
            onPass={() => stackRef.current?.swipeLeft()}
            onSuperLike={() => stackRef.current?.swipeUp()}
            onLike={() => stackRef.current?.swipeRight()}
          />
        )}

        <BottomNav active={activeNav} onChange={setActiveNav} />
      </div>
    </div>
  )
}