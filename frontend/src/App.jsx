import { useEffect, useMemo, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import CardStack from './components/CardStack.jsx'
import ActionButtons from './components/ActionButtons.jsx'
import BottomNav from './components/BottomNav.jsx'
import EmptyState from './components/EmptyState.jsx'
import MapView from './components/MapView.jsx'
import LuluScreen from './components/LuluScreen.jsx'
import LawyersScreen from './components/LawyersScreen.jsx'
import ProfileScreen from './components/ProfileScreen.jsx'
import WelcomeScreen from './components/WelcomeScreen.jsx'
import { useI18n } from './i18n.jsx'
import { seedLawyers } from './data/lawyers.js'
import { readRegisteredLawyers } from './data/lawyerStore.js'
import { readFavorites, writeFavorites } from './data/favorites.js'
import { readSavedAppointments, saveAppointment } from './data/appointments.js'

// Claves de src/locales para el título y subtítulo de cada pantalla.
const screenCopy = {
  explorar: { title: 'screen.explorar.title', subtitle: 'screen.explorar.subtitle' },
  abogados: { title: 'screen.abogados.title', subtitle: 'screen.abogados.subtitle' },
  lulu: { title: 'screen.lulu.title', subtitle: 'screen.lulu.subtitle' },
  mapa: { title: 'screen.mapa.title', subtitle: 'screen.mapa.subtitle' },
  perfil: { title: 'screen.perfil.title', subtitle: null },
}

export default function App({ firstVisit = false }) {
  const { t } = useI18n()
  const [showWelcome, setShowWelcome] = useState(firstVisit)
  // Consultas a lulu en esta sesión (no se guardan).
  const [luluQuestions, setLuluQuestions] = useState(0)
  const [theme, setTheme] = useState('light')
  // Abogados publicados desde el panel (localStorage). La lista completa se arma aquí
  // y se pasa a cada pantalla: ninguna pantalla importa los datos directamente.
  const [registeredLawyers, setRegisteredLawyers] = useState(readRegisteredLawyers)
  const lawyers = useMemo(() => [...seedLawyers, ...registeredLawyers], [registeredLawyers])
  const [swipedIds, setSwipedIds] = useState([])
  const [matches, setMatches] = useState(0)
  const [favoriteIds, setFavoriteIds] = useState(readFavorites)
  const [activeNav, setActiveNav] = useState('explorar')
  // Qué abrir al entrar a "abogados": un área (desde lulu) o un perfil (desde mi perfil).
  const [lawyersIntent, setLawyersIntent] = useState(null)
  const [savedAppointments, setSavedAppointments] = useState(readSavedAppointments)
  const stackRef = useRef(null)

  useEffect(() => writeFavorites(favoriteIds), [favoriteIds])

  // Los abogados nuevos van primero para que se vean al momento en explorar.
  const deck = useMemo(
    () =>
      lawyers
        .filter((lawyer) => !swipedIds.includes(lawyer.id))
        .sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew))),
    [lawyers, swipedIds],
  )
  const isEmpty = deck.length === 0

  function handleSwipe(id, direction) {
    setSwipedIds((current) => [...current, id])
    if (direction === 'right' || direction === 'up') {
      setMatches((m) => m + 1)
      setFavoriteIds((current) => (current.includes(id) ? current : [...current, id]))
    }
  }

  function handleReset() {
    setSwipedIds([])
    setMatches(0)
  }

  function removeFavorite(id) {
    setFavoriteIds((current) => current.filter((favoriteId) => favoriteId !== id))
  }

  function handleRegisteredChange(nextRegistered, publishedId) {
    setRegisteredLawyers(nextRegistered)
    if (publishedId !== undefined) {
      setSwipedIds((current) => current.filter((id) => id !== publishedId))
    }
  }

  function handleNavChange(key) {
    setLawyersIntent(null)
    setActiveNav(key)
  }

  function handleSeeLawyers(area) {
    setLawyersIntent({ area })
    setActiveNav('abogados')
  }

  function handleOpenLawyer(lawyerId) {
    setLawyersIntent({ lawyerId })
    setActiveNav('abogados')
  }

  // Tras "borrar todos mis datos": vacía también lo que la app tiene en memoria.
  function handleClearAllData() {
    setRegisteredLawyers([])
    setFavoriteIds([])
    setSwipedIds([])
    setSavedAppointments({ appointments: [], error: '' })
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
    return t('explore.matches', { count: matches })
  }, [matches, t])

  const copy = screenCopy[activeNav]

  return (
    <div className={`app-shell ${theme}`}>
      <div className="phone">
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          title={t(copy.title)}
          subtitle={copy.subtitle ? t(copy.subtitle) : null}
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
            <LawyersScreen
              key={JSON.stringify(lawyersIntent)}
              lawyers={lawyers}
              initialArea={lawyersIntent?.area ?? null}
              initialLawyerId={lawyersIntent?.lawyerId ?? null}
              onSaveAppointment={handleSaveAppointment}
            />
          )}
          {activeNav === 'lulu' && (
            <LuluScreen
              onSeeLawyers={handleSeeLawyers}
              onQuestionAsked={() => setLuluQuestions((n) => n + 1)}
            />
          )}
          {activeNav === 'mapa' && <MapView />}
          {activeNav === 'perfil' && (
            <ProfileScreen
              lawyers={lawyers}
              registeredLawyers={registeredLawyers}
              favoriteIds={favoriteIds}
              matches={matches}
              luluQuestions={luluQuestions}
              appointments={savedAppointments.appointments}
              appointmentsError={savedAppointments.error}
              onOpenLawyer={handleOpenLawyer}
              onRemoveFavorite={removeFavorite}
              onRegisteredChange={handleRegisteredChange}
              onGoToExplore={() => handleNavChange('explorar')}
              onClearAllData={handleClearAllData}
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

        <BottomNav active={activeNav} onChange={handleNavChange} />

        {showWelcome && <WelcomeScreen onDone={() => setShowWelcome(false)} />}
      </div>
    </div>
  )
}
