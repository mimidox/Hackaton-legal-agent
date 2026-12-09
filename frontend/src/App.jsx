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
import AuthScreen from './components/AuthScreen.jsx'
import ProfessionalAppointmentsScreen from './components/ProfessionalAppointmentsScreen.jsx'
import { useI18n } from './i18n.jsx'
import { seedLawyers } from './data/lawyers.js'
import { readRegisteredLawyers, replaceRegisteredLawyers } from './data/lawyerStore.js'
import { deleteFavorites, readFavorites, writeFavorites } from './data/favorites.js'
import { readSavedAppointments, replaceSavedAppointments, saveAppointment, updateAppointment } from './data/appointments.js'
import { deleteUserAccount, readSession, signOut } from './data/auth.js'
import { deleteChatHistory } from './data/chatHistory.js'
import { deleteUserPortal } from './data/userPortal.js'
import { readUsage, recordUsage } from './data/usage.js'
import { toLocalDateString } from './utils/format.js'
import DemoWorkspace from './components/DemoWorkspace.jsx'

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
  const [currentUser, setCurrentUser] = useState(readSession)
  const [showLogin, setShowLogin] = useState(() => !readSession() && !firstVisit)
  const [authError, setAuthError] = useState('')
  const [usage, setUsage] = useState(readUsage)
  const [theme, setTheme] = useState('light')
  // Abogados publicados desde el panel (localStorage). La lista completa se arma aquí
  // y se pasa a cada pantalla: ninguna pantalla importa los datos directamente.
  const [registeredLawyers, setRegisteredLawyers] = useState(readRegisteredLawyers)
  const lawyers = useMemo(() => [...seedLawyers, ...registeredLawyers], [registeredLawyers])
  const [swipedIds, setSwipedIds] = useState([])
  const [matches, setMatches] = useState(0)
  const [favoriteIds, setFavoriteIds] = useState(() => readFavorites(currentUser?.id))
  const [activeNav, setActiveNav] = useState(() => (
    currentUser?.role === 'professional'
      ? 'abogados'
      : currentUser?.role === 'admin'
        ? 'perfil'
        : 'explorar'
  ))
  // Qué abrir al entrar a "abogados": un área (desde lulu) o un perfil (desde mi perfil).
  const [lawyersIntent, setLawyersIntent] = useState(null)
  const [savedAppointments, setSavedAppointments] = useState(readSavedAppointments)
  const stackRef = useRef(null)
  const skipFavoritesWrite = useRef(false)
  const luluQuestions = usage.questions

  useEffect(() => {
    if (skipFavoritesWrite.current) {
      skipFavoritesWrite.current = false
      return
    }
    if (currentUser) writeFavorites(favoriteIds, currentUser.id)
  }, [favoriteIds, currentUser])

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
      setUsage(recordUsage('matches'))
      setFavoriteIds((current) => (current.includes(id) ? current : [...current, id]))
    }
  }

  function handleQuestionAsked() {
    setUsage(recordUsage('questions'))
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
    setActiveNav(currentUser?.role === 'professional' && key === 'explorar' ? 'abogados' : key)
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
    skipFavoritesWrite.current = true
    setRegisteredLawyers([])
    setFavoriteIds([])
    setSwipedIds([])
    setSavedAppointments({ appointments: [], error: '' })
    setCurrentUser(null)
    setShowLogin(true)
    setUsage({ questions: 0, matches: 0 })
  }

  function toggleTheme() {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'))
  }

  function handleSaveAppointment(appointment) {
    const appointments = saveAppointment({ ...appointment, bookedBy: currentUser?.id }, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  function canManageAppointment(appointment) {
    if (currentUser?.role === 'admin') return true
    if (currentUser?.role === 'professional') return appointment.lawyerId === currentUser.lawyerId
    return currentUser?.role === 'common' && appointment.bookedBy === currentUser.id
  }

  function handleCancelAppointment(id) {
    const appointment = savedAppointments.appointments.find((item) => item.id === id)
    if (!appointment || !canManageAppointment(appointment) || appointment.status === 'cancelada') {
      throw new Error(t('appointments.updateError'))
    }

    const appointments = updateAppointment(id, {
      status: 'cancelada',
      refundStatus: 'devuelta',
      refundAmount: appointment.price,
      refundedCommission: appointment.commission ?? 0,
      refundedProfessionalAmount: appointment.lawyerReceives ?? appointment.price,
      refundedAt: new Date().toISOString(),
    }, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  function handleRescheduleAppointment(id, appointmentDate, appointmentTime) {
    const appointment = savedAppointments.appointments.find((item) => item.id === id)
    if (!appointment || !canManageAppointment(appointment) || appointment.status !== 'confirmada') {
      throw new Error(t('appointments.updateError'))
    }
    const today = new Date()
    const selected = new Date(`${appointmentDate}T${appointmentTime}:00`)
    if (!appointmentDate || !appointmentTime || selected <= today) {
      throw new Error('Selecciona una fecha y hora futuras.')
    }
    const lawyer = lawyers.find((item) => item.id === appointment.lawyerId)
    if (lawyer && !(lawyer.availabilityDays ?? [1, 2, 3, 4, 5]).includes(selected.getDay())) {
      throw new Error('El abogado no atiende el día seleccionado.')
    }
    if (savedAppointments.appointments.some((item) => (
      item.id !== id
      && item.lawyerId === appointment.lawyerId
      && item.appointmentDate === appointmentDate
      && item.appointmentTime === appointmentTime
      && item.status !== 'cancelada'
    ))) {
      throw new Error('Ese horario ya está reservado.')
    }
    const appointments = updateAppointment(id, { appointmentDate, appointmentTime }, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  function handleRequestRefund(id) {
    const appointment = savedAppointments.appointments.find((item) => item.id === id)
    if (!appointment || currentUser?.role !== 'common' || !canManageAppointment(appointment) || appointment.status === 'cancelada' || appointment.refundStatus) {
      throw new Error('No se puede solicitar un reembolso para esta cita.')
    }
    const appointments = updateAppointment(id, {
      refundStatus: 'solicitada',
      refundRequestedAt: new Date().toISOString(),
    }, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  function handleCompleteAppointment(id) {
    const appointment = savedAppointments.appointments.find((item) => item.id === id)
    if (!appointment || currentUser?.role !== 'common' || !canManageAppointment(appointment) || appointment.status !== 'confirmada') {
      throw new Error(t('appointments.updateError'))
    }
    const today = toLocalDateString(new Date())
    const currentTime = new Date().toTimeString().slice(0, 5)
    if (appointment.appointmentDate > today || (appointment.appointmentDate === today && appointment.appointmentTime >= currentTime)) {
      throw new Error('Solo puedes marcar como realizado un servicio cuya fecha y hora ya pasó.')
    }
    const appointments = updateAppointment(id, { status: 'completada' }, savedAppointments.appointments)
    setSavedAppointments({ appointments, error: '' })
  }

  function handleDeleteAccount() {
    if (!currentUser) throw new Error('No hay una cuenta activa.')
    const userId = currentUser.id
    const anonymizedAppointments = savedAppointments.appointments.map((appointment) => (
      appointment.bookedBy === userId ? { ...appointment, bookedBy: 'deleted-account' } : appointment
    ))
    const appointments = replaceSavedAppointments(anonymizedAppointments)
    deleteUserPortal(userId)
    deleteChatHistory(userId)
    deleteFavorites(userId)
    deleteUserAccount(userId)
    skipFavoritesWrite.current = true
    setFavoriteIds([])
    setSavedAppointments({ appointments, error: '' })
    setCurrentUser(null)
    setShowLogin(true)
    setActiveNav('explorar')
    setAuthError('')
  }

  function handleRestoreBackup(snapshot) {
    const appointments = replaceSavedAppointments(snapshot.appointments)
    const restoredLawyers = replaceRegisteredLawyers(snapshot.registeredLawyers)
    setSavedAppointments({ appointments, error: '' })
    setRegisteredLawyers(restoredLawyers)
  }

  function handleLogout() {
    try {
      signOut()
      setCurrentUser(null)
      setShowLogin(true)
      setAuthError('')
    } catch {
      setAuthError(t('auth.storageError'))
    }
  }

  const roleAppointments = currentUser?.role === 'admin'
    ? savedAppointments.appointments
    : currentUser?.role === 'professional'
      ? savedAppointments.appointments.filter((appointment) => appointment.lawyerId === currentUser.lawyerId)
      : savedAppointments.appointments.filter((appointment) => appointment.bookedBy === currentUser?.id)

  function handleAuthenticated(user) {
    setCurrentUser(user)
    setFavoriteIds(readFavorites(user.id))
    setShowLogin(false)
    setAuthError('')
    setActiveNav(user.role === 'professional' ? 'abogados' : user.role === 'admin' ? 'perfil' : 'explorar')
  }

  const matchLabel = useMemo(() => {
    if (matches === 0) return null
    return t('explore.matches', { count: matches })
  }, [matches, t])

  const copy = activeNav === 'abogados' && currentUser?.role === 'professional'
    ? { title: 'professional.agendaTitle', subtitle: null }
    : screenCopy[activeNav]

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
            currentUser?.role === 'professional' ? (
              <ProfessionalAppointmentsScreen
                appointments={roleAppointments}
                appointmentsError={savedAppointments.error}
                userId={currentUser.id}
                onCancelAppointment={handleCancelAppointment}
              />
            ) : (
              <LawyersScreen
                key={JSON.stringify(lawyersIntent)}
                lawyers={lawyers}
                appointments={savedAppointments.appointments}
                initialArea={lawyersIntent?.area ?? null}
                initialLawyerId={lawyersIntent?.lawyerId ?? null}
                onSaveAppointment={handleSaveAppointment}
              />
            )
          )}
          {activeNav === 'lulu' && (
            <LuluScreen
              onSeeLawyers={currentUser?.role === 'professional' ? undefined : handleSeeLawyers}
              onQuestionAsked={handleQuestionAsked}
              user={currentUser}
            />
          )}
          {activeNav === 'mapa' && <MapView />}
          {activeNav === 'perfil' && currentUser && !showLogin && !showWelcome && (
            <>
              <ProfileScreen
                key={currentUser.id}
                lawyers={lawyers}
                registeredLawyers={registeredLawyers}
                favoriteIds={favoriteIds}
                matches={matches}
                luluQuestions={luluQuestions}
                appointments={roleAppointments}
                appointmentsError={savedAppointments.error}
                user={currentUser}
                role={currentUser.role}
                usage={{ ...usage, matches: usage.matches }}
                logoutError={authError}
                onOpenLawyer={handleOpenLawyer}
                onOpenDirectory={() => handleNavChange('abogados')}
                onRemoveFavorite={removeFavorite}
                onRegisteredChange={handleRegisteredChange}
                onGoToExplore={() => handleNavChange('explorar')}
                onClearAllData={handleClearAllData}
                onLogout={handleLogout}
                onCancelAppointment={handleCancelAppointment}
                onRescheduleAppointment={handleRescheduleAppointment}
                onRequestRefund={handleRequestRefund}
                onCompleteAppointment={handleCompleteAppointment}
                onDeleteAccount={handleDeleteAccount}
                onProfileChange={setCurrentUser}
                onRestoreBackup={handleRestoreBackup}
              />
              <DemoWorkspace
                key={currentUser.id}
                user={currentUser}
                appointments={roleAppointments}
              />
            </>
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

        <BottomNav
          active={activeNav}
          onChange={handleNavChange}
          role={currentUser?.role}
        />
        {showWelcome && (
          <WelcomeScreen onDone={() => {
            setShowWelcome(false)
            if (!currentUser) setShowLogin(true)
          }} />
        )}
        {showLogin && <AuthScreen onAuthenticated={handleAuthenticated} />}
      </div>
    </div>
  )
}
