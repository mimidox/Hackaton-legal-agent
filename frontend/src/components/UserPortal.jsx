import { useMemo, useState } from 'react'
import { LanguageSwitcher, useI18n } from '../i18n.jsx'
import { changeUserPassword, updateUserProfile } from '../data/auth.js'
import { formatAppointmentDate, formatBs, toLocalDateString } from '../utils/format.js'
import { lawyerSpecialty } from '../data/lawyers.js'
import { knowledgeBase } from '../lulu/knowledgeBase.js'
import { readUserPortal, writeUserPortal } from '../data/userPortal.js'
import { canSpeak, speak } from '../hooks/useSpeech.js'
import './UserPortal.css'

const modules = [
  ['profile', 'Perfil'],
  ['cases', 'Mis casos'],
  ['documents', 'Documentos'],
  ['appointments', 'Mis citas'],
  ['payments', 'Mis pagos'],
  ['directory', 'Abogados'],
  ['lawyer', 'Perfil abogado'],
  ['compare', 'Comparar'],
  ['favorites', 'Favoritos'],
  ['messages', 'Mensajes'],
  ['notifications', 'Notificaciones'],
  ['library', 'Biblioteca'],
  ['reviews', 'Reseñas'],
  ['subscription', 'Lulu Pro'],
  ['support', 'Soporte'],
  ['privacy', 'Privacidad'],
  ['accessibility', 'Accesibilidad'],
]

const stages = ['Orientación', 'Preparación', 'Presentado', 'En revisión', 'Audiencia', 'Concluido']
const supportedDocuments = new Set(['application/pdf', 'image/jpeg', 'image/png'])
const maxDocumentBytes = 1024 * 1024

function downloadText(filename, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function dateLabel(value, locale) {
  if (!value) return 'Sin fecha'
  return formatAppointmentDate(value, locale)
}

function isAppointmentPast(appointment) {
  const today = toLocalDateString(new Date())
  const currentTime = new Date().toTimeString().slice(0, 5)
  return appointment.appointmentDate < today
    || (appointment.appointmentDate === today && appointment.appointmentTime < currentTime)
}

function safeFileName(value) {
  return value.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
}

export default function UserPortal({
  user,
  lawyers = [],
  favoriteIds = [],
  appointments = [],
  appointmentsError = '',
  onRemoveFavorite,
  onOpenLawyer,
  onOpenDirectory,
  onLogout,
  onProfileChange,
  onCancelAppointment,
  onRescheduleAppointment,
  onRequestRefund,
  onCompleteAppointment,
  onDeleteAccount,
  logoutError = '',
}) {
  const { t, locale, speechLang } = useI18n()
  const [portal, setPortal] = useState(() => readUserPortal(user.id))
  const [activeModule, setActiveModule] = useState('profile')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [profileDraft, setProfileDraft] = useState({ name: user.name, email: user.email })
  const [passwordDraft, setPasswordDraft] = useState({ currentPassword: '', newPassword: '' })
  const [caseDraft, setCaseDraft] = useState({ title: '', caseNumber: '', stage: stages[0], deadline: '' })
  const [messageDraft, setMessageDraft] = useState({ appointmentId: '', body: '' })
  const [supportDraft, setSupportDraft] = useState({ subject: '', message: '' })
  const [notificationDraft, setNotificationDraft] = useState({ title: '', date: '' })
  const [selectedLawyerId, setSelectedLawyerId] = useState(lawyers[0]?.id ?? '')
  const [compareIds, setCompareIds] = useState(lawyers.slice(0, 2).map((lawyer) => lawyer.id))
  const [documentShareTarget, setDocumentShareTarget] = useState({})
  const [reviewDraft, setReviewDraft] = useState({ appointmentId: '', rating: '5', comment: '' })
  const [confirmDelete, setConfirmDelete] = useState(false)

  const favoriteLawyers = favoriteIds.map((id) => lawyers.find((lawyer) => lawyer.id === id)).filter(Boolean)
  const contractedLawyers = useMemo(() => {
    const ids = new Set(appointments.filter((item) => item.status !== 'cancelada').map((item) => item.lawyerId))
    return lawyers.filter((lawyer) => ids.has(lawyer.id))
  }, [appointments, lawyers])
  const selectedLawyer = lawyers.find((lawyer) => String(lawyer.id) === String(selectedLawyerId))
  const compareLawyers = compareIds.map((id) => lawyers.find((lawyer) => lawyer.id === Number(id))).filter(Boolean)
  const reviewableAppointments = appointments.filter((appointment) => (
    appointment.status !== 'cancelada'
    && (appointment.status === 'completada' || isAppointmentPast(appointment))
  ))
  const notifications = [
    ...appointments
      .filter((appointment) => appointment.status !== 'cancelada' && appointment.appointmentDate >= toLocalDateString(new Date()))
      .map((appointment) => ({
        id: `appointment-${appointment.id}`,
        title: `Cita con ${appointment.lawyerName}`,
        date: appointment.appointmentDate,
        detail: `${dateLabel(appointment.appointmentDate, locale)} · ${appointment.appointmentTime}`,
      })),
    ...portal.cases.filter((item) => item.deadline).map((item) => ({
      id: `case-${item.id}`,
      title: `Plazo: ${item.title}`,
      date: item.deadline,
      detail: `Caso · ${item.stage}`,
    })),
    ...portal.customNotifications.map((item) => ({
      id: item.id,
      title: item.title,
      date: item.date,
      detail: 'Recordatorio local',
    })),
  ].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))

  function savePortal(patch, message = 'Guardado en este dispositivo.') {
    const next = { ...portal, ...patch }
    try {
      writeUserPortal(user.id, next)
      setPortal(next)
      setNotice(message)
      setError('')
      return true
    } catch {
      setError('No se pudo guardar. El almacenamiento local podría estar lleno.')
      return false
    }
  }

  function saveProfile(event) {
    event.preventDefault()
    let result
    try {
      result = updateUserProfile(user.id, profileDraft)
    } catch {
      setError('No se pudo guardar el perfil en el almacenamiento local.')
      return
    }
    if (result.error) {
      setError(result.error)
      return
    }
    onProfileChange?.(result.user)
    setProfileDraft({ name: result.user.name, email: result.user.email })
    setNotice('Perfil actualizado en esta demostración local.')
    setError('')
  }

  function updatePassword(event) {
    event.preventDefault()
    let result
    try {
      result = changeUserPassword(user.id, passwordDraft)
    } catch {
      setError('No se pudo actualizar la contraseña local.')
      return
    }
    if (result.error) {
      setError(result.error)
      return
    }
    setPasswordDraft({ currentPassword: '', newPassword: '' })
    setNotice('Contraseña actualizada localmente. No se envió ninguna notificación.')
    setError('')
  }

  function createCase(event) {
    event.preventDefault()
    const title = caseDraft.title.trim()
    if (!title) return
    const item = {
      ...caseDraft,
      id: `case-${Date.now().toString(36)}`,
      title,
      caseNumber: caseDraft.caseNumber.trim(),
      createdAt: new Date().toISOString(),
    }
    if (savePortal({ cases: [item, ...portal.cases] }, 'Caso añadido a tu seguimiento local.')) {
      setCaseDraft({ title: '', caseNumber: '', stage: stages[0], deadline: '' })
    }
  }

  function uploadDocument(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!supportedDocuments.has(file.type)) {
      setError('Solo se aceptan PDF, JPG y PNG.')
      return
    }
    if (file.size > maxDocumentBytes) {
      setError('El tamaño máximo por documento en esta demo es 1 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const documentRecord = {
        id: `document-${Date.now().toString(36)}`,
        name: file.name,
        type: file.type,
        size: file.size,
        content: String(reader.result),
        createdAt: new Date().toISOString(),
        sharedWith: null,
      }
      savePortal({ documents: [documentRecord, ...portal.documents] }, 'Documento guardado solo en este navegador.')
    }
    reader.onerror = () => setError('No se pudo leer el archivo seleccionado.')
    reader.readAsDataURL(file)
  }

  function downloadDocument(documentRecord) {
    const link = document.createElement('a')
    link.href = documentRecord.content
    link.download = safeFileName(documentRecord.name)
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  function shareDocument(documentId) {
    const lawyerId = Number(documentShareTarget[documentId])
    const lawyer = contractedLawyers.find((item) => item.id === lawyerId)
    if (!lawyer) {
      setError('Elige un abogado con una cita vigente.')
      return
    }
    const documents = portal.documents.map((item) => item.id === documentId
      ? { ...item, sharedWith: { lawyerId: lawyer.id, lawyerName: lawyer.name, sharedAt: new Date().toISOString() } }
      : item)
    savePortal({ documents }, `Compartición simulada con ${lawyer.name}; no se transfirió el archivo.`)
  }

  function sendMessage(event) {
    event.preventDefault()
    const appointment = appointments.find((item) => item.id === messageDraft.appointmentId)
    const body = messageDraft.body.trim()
    if (!appointment || !body) return
    const message = {
      id: `message-${Date.now().toString(36)}`,
      appointmentId: appointment.id,
      lawyerId: appointment.lawyerId,
      lawyerName: appointment.lawyerName,
      body,
      createdAt: new Date().toISOString(),
      sender: 'usuario',
    }
    if (savePortal({ messages: [message, ...portal.messages] }, 'Mensaje guardado localmente; no fue enviado al abogado.')) {
      setMessageDraft({ ...messageDraft, body: '' })
    }
  }

  function addNotification(event) {
    event.preventDefault()
    const title = notificationDraft.title.trim()
    if (!title || !notificationDraft.date) return
    const item = { ...notificationDraft, id: `reminder-${Date.now().toString(36)}`, title, createdAt: new Date().toISOString() }
    if (savePortal({ customNotifications: [item, ...portal.customNotifications] }, 'Recordatorio local creado.')) {
      setNotificationDraft({ title: '', date: '' })
    }
  }

  function submitReview(event) {
    event.preventDefault()
    const appointment = reviewableAppointments.find((item) => item.id === reviewDraft.appointmentId)
    if (!appointment || portal.reviews.some((item) => item.appointmentId === appointment.id)) {
      setError('Elige una cita completada que aún no hayas reseñado.')
      return
    }
    const review = {
      id: `review-${Date.now().toString(36)}`,
      appointmentId: appointment.id,
      lawyerId: appointment.lawyerId,
      lawyerName: appointment.lawyerName,
      rating: Number(reviewDraft.rating),
      comment: reviewDraft.comment.trim(),
      createdAt: new Date().toISOString(),
    }
    if (savePortal({ reviews: [review, ...portal.reviews] }, 'Reseña guardada en tu perfil local.')) {
      setReviewDraft({ appointmentId: '', rating: '5', comment: '' })
    }
  }

  function createSupportTicket(event) {
    event.preventDefault()
    if (!supportDraft.subject.trim() || !supportDraft.message.trim()) return
    const ticket = {
      ...supportDraft,
      id: `support-${Date.now().toString(36)}`,
      status: 'abierto',
      createdAt: new Date().toISOString(),
    }
    if (savePortal({ supportTickets: [ticket, ...portal.supportTickets] }, 'Reclamo guardado localmente; no fue enviado a soporte.')) {
      setSupportDraft({ subject: '', message: '' })
    }
  }

  function requestAccountDeletion() {
    try {
      onDeleteAccount?.()
      setConfirmDelete(false)
    } catch {
      setError('No se pudo eliminar la cuenta local.')
    }
  }

  function updatePreference(key, value) {
    savePortal({ preferences: { ...portal.preferences, [key]: value } })
  }

  function runAppointmentAction(action, successMessage) {
    try {
      action()
      setNotice(successMessage)
      setError('')
    } catch (actionError) {
      setError(actionError.message || 'No se pudo actualizar la cita.')
    }
  }

  function renderAppointmentCard(appointment) {
    const refunded = appointment.refundStatus === 'devuelta'
    const refundRequested = appointment.refundStatus === 'solicitada'
    return (
      <article className="user-portal-card" key={appointment.id}>
        <div className="user-portal-card-heading">
          <strong>{appointment.lawyerName}</strong>
          <span className={`user-status-pill ${appointment.status === 'cancelada' ? 'user-status-muted' : ''}`}>{appointment.status || 'confirmada'}</span>
        </div>
        <p>{dateLabel(appointment.appointmentDate, locale)} · {appointment.appointmentTime}</p>
        <p>{formatBs(appointment.price, locale)} · {appointment.paymentMethod}</p>
        <p>Código: {appointment.confirmationCode || appointment.id}</p>
        {appointment.status === 'confirmada' && (
          <>
            <form className="user-portal-inline-form" onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              runAppointmentAction(
                () => onRescheduleAppointment?.(appointment.id, String(form.get('date')), String(form.get('time'))),
                'Cita reprogramada en la demostración local.',
              )
            }}>
              <label>Nueva fecha<input name="date" type="date" required min={toLocalDateString(new Date())} defaultValue={appointment.appointmentDate} /></label>
              <label>Hora<input name="time" type="time" required defaultValue={appointment.appointmentTime} /></label>
              <button type="submit">Reprogramar</button>
            </form>
            <div className="user-portal-actions">
              <button type="button" onClick={() => runAppointmentAction(
                () => onCancelAppointment?.(appointment.id),
                'Cita cancelada; la devolución se registró en esta demostración local.',
              )}>Cancelar cita</button>
              {isAppointmentPast(appointment) && <button type="button" onClick={() => runAppointmentAction(
                () => onCompleteAppointment?.(appointment.id),
                'Servicio marcado como realizado.',
              )}>Marcar servicio realizado</button>}
            </div>
          </>
        )}
        {refundRequested && <p className="user-portal-note">Reembolso solicitado · pendiente de revisión (demo).</p>}
        {refunded && <p className="user-portal-note">Reembolso registrado: {formatBs(appointment.refundAmount || 0, locale)}.</p>}
      </article>
    )
  }

  return (
    <div className="user-portal" style={{ '--user-text-scale': portal.preferences.textScale }}>
      <header className="user-portal-header">
        <div>
          <p>Cuenta personal · demo local</p>
          <h1>Hola, {user.name}</h1>
        </div>
        <button type="button" onClick={onLogout}>Cerrar sesión</button>
      </header>

      <nav className="user-portal-tabs" aria-label="Módulos de usuario">
        {modules.map(([key, label]) => (
          <button
            type="button"
            className={activeModule === key ? 'user-portal-tab-active' : ''}
            key={key}
            onClick={() => { setActiveModule(key); setError(''); setNotice('') }}
          >
            {label}
          </button>
        ))}
      </nav>

      {notice && <p className="user-portal-notice" role="status">{notice}</p>}
      {error && <p className="user-portal-error" role="alert">{error}</p>}
      {logoutError && <p className="user-portal-error" role="alert">{logoutError}</p>}

      {activeModule === 'profile' && (
        <section className="user-portal-module">
          <h2>Perfil personal</h2>
          <form className="user-portal-panel" onSubmit={saveProfile}>
            <label>Nombre<input required value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} /></label>
            <label>Correo<input required type="email" value={profileDraft.email} onChange={(event) => setProfileDraft({ ...profileDraft, email: event.target.value })} /></label>
            <button type="submit">Guardar perfil</button>
          </form>
          <section className="user-portal-panel">
            <h3>Preferencias e idioma</h3>
            <LanguageSwitcher />
            <p className="user-portal-disclaimer">El idioma se aplica al resto de la app; algunos módulos de demostración se muestran en español.</p>
          </section>
          <div className="user-portal-quick-grid">
            <button type="button" onClick={() => setActiveModule('appointments')}>Citas <strong>{appointments.length}</strong></button>
            <button type="button" onClick={() => setActiveModule('favorites')}>Favoritos <strong>{favoriteLawyers.length}</strong></button>
            <button type="button" onClick={() => setActiveModule('cases')}>Casos <strong>{portal.cases.length}</strong></button>
          </div>
        </section>
      )}

      {activeModule === 'cases' && (
        <section className="user-portal-module">
          <h2>Mis casos</h2>
          <p className="user-portal-disclaimer">Seguimiento personal simulado; no consulta expedientes de juzgados.</p>
          <form className="user-portal-panel" onSubmit={createCase}>
            <label>Nombre o asunto<input required value={caseDraft.title} onChange={(event) => setCaseDraft({ ...caseDraft, title: event.target.value })} /></label>
            <label>Número de referencia (opcional)<input value={caseDraft.caseNumber} onChange={(event) => setCaseDraft({ ...caseDraft, caseNumber: event.target.value })} /></label>
            <label>Etapa<select value={caseDraft.stage} onChange={(event) => setCaseDraft({ ...caseDraft, stage: event.target.value })}>{stages.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
            <label>Próximo plazo<input type="date" min={toLocalDateString(new Date())} value={caseDraft.deadline} onChange={(event) => setCaseDraft({ ...caseDraft, deadline: event.target.value })} /></label>
            <button type="submit">Añadir caso</button>
          </form>
          {portal.cases.map((item) => (
            <article className="user-portal-card" key={item.id}>
              <strong>{item.title}</strong>
              <p>{item.caseNumber || 'Sin número externo'} · {item.stage}</p>
              {item.deadline && <p>Próximo plazo: {dateLabel(item.deadline, locale)}</p>}
              <label>Actualizar etapa
                <select value={item.stage} onChange={(event) => savePortal({ cases: portal.cases.map((entry) => entry.id === item.id ? { ...entry, stage: event.target.value, updatedAt: new Date().toISOString() } : entry) })}>
                  {stages.map((stage) => <option key={stage}>{stage}</option>)}
                </select>
              </label>
              <button type="button" onClick={() => savePortal({ cases: portal.cases.filter((entry) => entry.id !== item.id) }, 'Caso eliminado del seguimiento local.')}>Eliminar seguimiento</button>
            </article>
          ))}
          {portal.cases.length === 0 && <p className="user-portal-empty">Todavía no tienes casos registrados.</p>}
        </section>
      )}

      {activeModule === 'documents' && (
        <section className="user-portal-module">
          <h2>Mis documentos</h2>
          <p className="user-portal-warning">Demo local: los archivos quedan sin cifrar en este navegador. No subas documentos legales reales ni información sensible.</p>
          <section className="user-portal-panel">
            <label>Subir PDF o imagen (máximo 1 MB)<input type="file" accept="application/pdf,image/jpeg,image/png" onChange={uploadDocument} /></label>
          </section>
          {portal.documents.map((documentRecord) => (
            <article className="user-portal-card" key={documentRecord.id}>
              <strong>{documentRecord.name}</strong>
              <p>{Math.ceil(documentRecord.size / 1024)} KB · {new Date(documentRecord.createdAt).toLocaleDateString(locale)}</p>
              {documentRecord.sharedWith && <p>Estado: compartición simulada con {documentRecord.sharedWith.lawyerName}.</p>}
              <div className="user-portal-actions">
                <button type="button" onClick={() => downloadDocument(documentRecord)}>Descargar</button>
                <button type="button" onClick={() => savePortal({ documents: portal.documents.filter((item) => item.id !== documentRecord.id) }, 'Documento eliminado del dispositivo.')}>Eliminar</button>
              </div>
              {contractedLawyers.length > 0 && !documentRecord.sharedWith && (
                <div className="user-portal-share-row">
                  <select
                    aria-label={`Abogado para compartir ${documentRecord.name}`}
                    value={documentShareTarget[documentRecord.id] ?? ''}
                    onChange={(event) => setDocumentShareTarget({ ...documentShareTarget, [documentRecord.id]: event.target.value })}
                  >
                    <option value="">Compartir con abogado de una cita</option>
                    {contractedLawyers.map((lawyer) => <option key={lawyer.id} value={lawyer.id}>{lawyer.name}</option>)}
                  </select>
                  <button type="button" onClick={() => shareDocument(documentRecord.id)}>Compartir (demo)</button>
                </div>
              )}
            </article>
          ))}
          {portal.documents.length === 0 && <p className="user-portal-empty">No hay documentos locales.</p>}
        </section>
      )}

      {activeModule === 'appointments' && (
        <section className="user-portal-module">
          <h2>Mis citas</h2>
          {appointmentsError && <p className="user-portal-error" role="alert">{t(appointmentsError)}</p>}
          {appointments.map(renderAppointmentCard)}
          {appointments.length === 0 && <p className="user-portal-empty">No tienes citas agendadas. Explora el directorio para reservar.</p>}
          <button type="button" onClick={onOpenDirectory}>Ir al directorio de abogados</button>
        </section>
      )}

      {activeModule === 'payments' && (
        <section className="user-portal-module">
          <h2>Mis pagos</h2>
          <p className="user-portal-disclaimer">Pagos, comprobantes y reembolsos son simulados; no se procesa dinero.</p>
          {appointments.map((appointment) => (
            <article className="user-portal-card" key={appointment.id}>
              <strong>{appointment.lawyerName} · {formatBs(appointment.price, locale)}</strong>
              <p>{dateLabel(appointment.appointmentDate, locale)} · {appointment.paymentMethod} · {appointment.status || 'confirmada'}</p>
              <p>Comprobante: {appointment.confirmationCode || appointment.id}</p>
              <div className="user-portal-actions">
                <button type="button" onClick={() => downloadText(
                  `comprobante-${safeFileName(appointment.confirmationCode || appointment.id)}.txt`,
                  `Ama Llulla · Comprobante de demostración\nAbogado: ${appointment.lawyerName}\nFecha: ${appointment.appointmentDate} ${appointment.appointmentTime}\nMonto: ${formatBs(appointment.price, locale)}\nCódigo: ${appointment.confirmationCode || appointment.id}\nPago simulado; sin validez tributaria.`,
                )}>Descargar comprobante</button>
                {appointment.status !== 'cancelada' && !appointment.refundStatus && (
                  <button type="button" onClick={() => runAppointmentAction(
                    () => onRequestRefund?.(appointment.id),
                    'Solicitud de reembolso guardada para revisión simulada.',
                  )}>Solicitar reembolso</button>
                )}
              </div>
              {appointment.refundStatus === 'solicitada' && <p>Reembolso solicitado · pendiente de revisión.</p>}
              {appointment.refundStatus === 'devuelta' && <p>Reembolso registrado: {formatBs(appointment.refundAmount || 0, locale)}.</p>}
            </article>
          ))}
          {appointments.length === 0 && <p className="user-portal-empty">No tienes pagos registrados.</p>}
        </section>
      )}

      {activeModule === 'directory' && (
        <section className="user-portal-module">
          <h2>Directorio de abogados</h2>
          <p>Busca por especialidad, precio, idioma y disponibilidad en el directorio.</p>
          <button type="button" onClick={onOpenDirectory}>Abrir directorio y reservar una cita</button>
          <div className="user-portal-list">
            {lawyers.slice(0, 5).map((lawyer) => (
              <button className="user-portal-lawyer-row" type="button" key={lawyer.id} onClick={() => onOpenLawyer?.(lawyer.id)}>
                <span><strong>{lawyer.name}</strong><small>{lawyerSpecialty(lawyer, t)}</small></span>
                <span>{formatBs(lawyer.priceAmount, locale)} · ⭐ {lawyer.rating || '—'}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {activeModule === 'lawyer' && (
        <section className="user-portal-module">
          <h2>Perfil del abogado</h2>
          <label>Seleccionar abogado
            <select value={selectedLawyerId} onChange={(event) => setSelectedLawyerId(event.target.value)}>
              {lawyers.map((lawyer) => <option key={lawyer.id} value={lawyer.id}>{lawyer.name}</option>)}
            </select>
          </label>
          {selectedLawyer && (
            <article className="user-portal-card">
              <h3>{selectedLawyer.name}</h3>
              <p>{lawyerSpecialty(selectedLawyer, t)}</p>
              <p>{selectedLawyer.matricula ? `Credencial demo verificada · ${selectedLawyer.matricula}` : 'Credencial no verificada en esta demo.'}</p>
              <p>Experiencia: {selectedLawyer.casesCount || 0} casos reportados · {selectedLawyer.rating ? `⭐ ${selectedLawyer.rating}` : 'Sin valoraciones'}</p>
              <p>Tarifa: {formatBs(selectedLawyer.priceAmount, locale)} · {t(`modality.${selectedLawyer.modality}`)}</p>
              <p>Idiomas: {selectedLawyer.languages.map((language) => t(`language.${language}`)).join(', ')}</p>
              {selectedLawyer.description && <p>{selectedLawyer.description}</p>}
              <button type="button" onClick={() => onOpenLawyer?.(selectedLawyer.id)}>Ver perfil y disponibilidad</button>
            </article>
          )}
        </section>
      )}

      {activeModule === 'compare' && (
        <section className="user-portal-module">
          <h2>Comparador de abogados</h2>
          <p>Selecciona hasta tres perfiles para comparar especialidad, tarifa, idioma y valoración.</p>
          {[0, 1, 2].map((index) => (
            <label key={index}>Abogado {index + 1}
              <select value={compareIds[index] ?? ''} onChange={(event) => {
                const next = [...compareIds]
                next[index] = Number(event.target.value)
                setCompareIds(next.filter(Boolean))
              }}>
                <option value="">Seleccionar</option>
                {lawyers.map((lawyer) => <option key={lawyer.id} value={lawyer.id}>{lawyer.name}</option>)}
              </select>
            </label>
          ))}
          <div className="user-portal-compare-grid">
            {compareLawyers.map((lawyer) => (
              <article className="user-portal-card" key={lawyer.id}>
                <strong>{lawyer.name}</strong>
                <p>{lawyerSpecialty(lawyer, t)}</p>
                <p>{formatBs(lawyer.priceAmount, locale)} · ⭐ {lawyer.rating || '—'}</p>
                <p>{lawyer.casesCount || 0} casos · {lawyer.languages.map((language) => t(`language.${language}`)).join(', ')}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {activeModule === 'favorites' && (
        <section className="user-portal-module">
          <h2>Favoritos</h2>
          {favoriteLawyers.map((lawyer) => (
            <article className="user-portal-card" key={lawyer.id}>
              <button className="user-portal-link" type="button" onClick={() => onOpenLawyer?.(lawyer.id)}>{lawyer.name}</button>
              <p>{lawyerSpecialty(lawyer, t)} · {formatBs(lawyer.priceAmount, locale)}</p>
              <button type="button" onClick={() => onRemoveFavorite?.(lawyer.id)}>Quitar de favoritos</button>
            </article>
          ))}
          {favoriteLawyers.length === 0 && <p className="user-portal-empty">Aún no guardaste abogados.</p>}
          <button type="button" onClick={onOpenDirectory}>Buscar abogados</button>
        </section>
      )}

      {activeModule === 'messages' && (
        <section className="user-portal-module">
          <h2>Mensajería</h2>
          <p className="user-portal-warning">Mensajes de demostración guardados en este navegador; no se envían ni son privados frente a otras personas que usen este dispositivo.</p>
          <form className="user-portal-panel" onSubmit={sendMessage}>
            <label>Cita / abogado
              <select required value={messageDraft.appointmentId} onChange={(event) => setMessageDraft({ ...messageDraft, appointmentId: event.target.value })}>
                <option value="">Seleccionar una cita</option>
                {appointments.filter((item) => item.status !== 'cancelada').map((item) => <option key={item.id} value={item.id}>{item.lawyerName} · {item.appointmentDate}</option>)}
              </select>
            </label>
            <label>Mensaje<textarea required value={messageDraft.body} onChange={(event) => setMessageDraft({ ...messageDraft, body: event.target.value })} /></label>
            <button type="submit">Guardar mensaje (demo)</button>
          </form>
          {portal.messages.map((message) => (
            <article className="user-portal-card" key={message.id}>
              <strong>Para {message.lawyerName}</strong>
              <p>{message.body}</p>
              <small>{new Date(message.createdAt).toLocaleString(locale)} · Borrador local</small>
            </article>
          ))}
        </section>
      )}

      {activeModule === 'notifications' && (
        <section className="user-portal-module">
          <h2>Notificaciones y recordatorios</h2>
          <p>Se muestran recordatorios locales de citas y plazos que registraste; no se envían notificaciones push.</p>
          <form className="user-portal-panel" onSubmit={addNotification}>
            <label>Recordatorio<input required value={notificationDraft.title} onChange={(event) => setNotificationDraft({ ...notificationDraft, title: event.target.value })} /></label>
            <label>Fecha<input required type="date" min={toLocalDateString(new Date())} value={notificationDraft.date} onChange={(event) => setNotificationDraft({ ...notificationDraft, date: event.target.value })} /></label>
            <button type="submit">Añadir recordatorio</button>
          </form>
          {notifications.map((item) => (
            <article className="user-portal-card" key={item.id}>
              <strong>{item.title}</strong><p>{dateLabel(item.date, locale)} · {item.detail}</p>
              {item.id.startsWith('reminder-') && <button type="button" onClick={() => savePortal({ customNotifications: portal.customNotifications.filter((reminder) => reminder.id !== item.id) })}>Eliminar recordatorio</button>}
            </article>
          ))}
          {notifications.length === 0 && <p className="user-portal-empty">No tienes recordatorios próximos.</p>}
        </section>
      )}

      {activeModule === 'library' && (
        <section className="user-portal-module">
          <h2>Biblioteca jurídica</h2>
          <p className="user-portal-disclaimer">Material informativo de la base local de Lulu; verifica vigencia y consulta a un profesional.</p>
          {knowledgeBase.map((topic) => (
            <details className="user-portal-card" key={topic.id}>
              <summary>{topic.titulo}</summary>
              <p>{topic.respuesta}</p>
              <ul>{topic.citas.map((citation, index) => (
                <li key={`${topic.id}-${index}`}>
                  <strong>{citation.norma} · {citation.articulo}</strong>
                  <p>{citation.resumen}</p>
                  <a href={citation.url} target="_blank" rel="noreferrer">Consultar norma</a>
                </li>
              ))}</ul>
            </details>
          ))}
        </section>
      )}

      {activeModule === 'reviews' && (
        <section className="user-portal-module">
          <h2>Reseñas</h2>
          <p>Solo puedes dejar una reseña local cuando la cita haya terminado.</p>
          <form className="user-portal-panel" onSubmit={submitReview}>
            <label>Cita completada
              <select required value={reviewDraft.appointmentId} onChange={(event) => setReviewDraft({ ...reviewDraft, appointmentId: event.target.value })}>
                <option value="">Seleccionar</option>
                {reviewableAppointments.filter((item) => !portal.reviews.some((review) => review.appointmentId === item.id)).map((item) => <option key={item.id} value={item.id}>{item.lawyerName} · {item.appointmentDate}</option>)}
              </select>
            </label>
            <label>Calificación
              <select value={reviewDraft.rating} onChange={(event) => setReviewDraft({ ...reviewDraft, rating: event.target.value })}>
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{'⭐'.repeat(rating)} ({rating})</option>)}
              </select>
            </label>
            <label>Comentario<textarea maxLength={500} value={reviewDraft.comment} onChange={(event) => setReviewDraft({ ...reviewDraft, comment: event.target.value })} /></label>
            <button type="submit">Guardar reseña</button>
          </form>
          {portal.reviews.map((review) => <article className="user-portal-card" key={review.id}><strong>{review.lawyerName} · {'⭐'.repeat(review.rating)}</strong><p>{review.comment || 'Sin comentario'}</p></article>)}
          {portal.reviews.length === 0 && <p className="user-portal-empty">Todavía no has enviado reseñas.</p>}
        </section>
      )}

      {activeModule === 'subscription' && (
        <section className="user-portal-module">
          <h2>Suscripción Lulu Pro</h2>
          <article className="user-portal-card">
            <strong>{portal.subscription.active ? 'Lulu Pro · activa (demo)' : 'Plan gratuito'}</strong>
            <p>{portal.subscription.active ? 'Acceso de demostración habilitado en este dispositivo.' : 'Activa una suscripción de prueba para visualizar el estado Pro.'}</p>
            <p>Precio de muestra: Bs. 25/mes · sin cobros reales.</p>
            <button type="button" onClick={() => savePortal({
              subscription: {
                plan: portal.subscription.active ? 'free' : 'pro',
                active: !portal.subscription.active,
                updatedAt: new Date().toISOString(),
              },
            }, 'Suscripción de demostración actualizada.')}>
              {portal.subscription.active ? 'Cancelar Lulu Pro' : 'Activar Lulu Pro (demo)'}
            </button>
          </article>
        </section>
      )}

      {activeModule === 'support' && (
        <section className="user-portal-module">
          <h2>Soporte</h2>
          <form className="user-portal-panel" onSubmit={createSupportTicket}>
            <label>Asunto<input required value={supportDraft.subject} onChange={(event) => setSupportDraft({ ...supportDraft, subject: event.target.value })} /></label>
            <label>Reclamo o solicitud<textarea required value={supportDraft.message} onChange={(event) => setSupportDraft({ ...supportDraft, message: event.target.value })} /></label>
            <button type="submit">Guardar solicitud (demo)</button>
          </form>
          {portal.supportTickets.map((ticket) => <article className="user-portal-card" key={ticket.id}><strong>{ticket.subject} · {ticket.status}</strong><p>{ticket.message}</p></article>)}
          <p className="user-portal-disclaimer">Los reclamos se guardan en este navegador y no llegan al equipo de soporte.</p>
        </section>
      )}

      {activeModule === 'privacy' && (
        <section className="user-portal-module">
          <h2>Privacidad y seguridad</h2>
          <p className="user-portal-warning">La app es local: sesiones y contraseñas no tienen cifrado de servidor; el indicador MFA no añade un segundo factor real.</p>
          <form className="user-portal-panel" onSubmit={updatePassword}>
            <h3>Cambiar contraseña</h3>
            <label>Contraseña actual<input type="password" autoComplete="current-password" required value={passwordDraft.currentPassword} onChange={(event) => setPasswordDraft({ ...passwordDraft, currentPassword: event.target.value })} /></label>
            <label>Nueva contraseña<input type="password" autoComplete="new-password" minLength={6} required value={passwordDraft.newPassword} onChange={(event) => setPasswordDraft({ ...passwordDraft, newPassword: event.target.value })} /></label>
            <button type="submit">Actualizar contraseña local</button>
          </form>
          <section className="user-portal-panel">
            <h3>Sesión y autenticación</h3>
            <p>Sesión activa: {user.email} · este navegador</p>
            <label className="user-portal-check"><input type="checkbox" checked={portal.preferences.mfaEnabled} onChange={(event) => updatePreference('mfaEnabled', event.target.checked)} />Indicador MFA (solo visual)</label>
            <button type="button" onClick={onLogout}>Cerrar esta sesión</button>
          </section>
          <section className="user-portal-panel user-portal-delete">
            <h3>Eliminar cuenta</h3>
            {!confirmDelete
              ? <button type="button" onClick={() => setConfirmDelete(true)}>Solicitar eliminación</button>
              : <><p>Se borrarán los datos locales de esta cuenta, chats, favoritos y documentos. La acción no se puede deshacer.</p><div className="user-portal-actions"><button type="button" onClick={requestAccountDeletion}>Confirmar eliminación</button><button type="button" onClick={() => setConfirmDelete(false)}>Conservar cuenta</button></div></>}
          </section>
        </section>
      )}

      {activeModule === 'accessibility' && (
        <section className="user-portal-module">
          <h2>Accesibilidad</h2>
          <section className="user-portal-panel">
            <label>Tamaño de texto del panel
              <select value={portal.preferences.textScale} onChange={(event) => updatePreference('textScale', event.target.value)}>
                <option value="1">Normal</option><option value="1.15">Grande</option><option value="1.3">Muy grande</option>
              </select>
            </label>
            <label className="user-portal-check"><input type="checkbox" checked={portal.preferences.readAloud} onChange={(event) => updatePreference('readAloud', event.target.checked)} />Prefiero lectura en voz alta</label>
            <LanguageSwitcher />
            <p>La lectura en voz alta y el dictado están disponibles en Lulu con el lector del navegador ({speechLang}).</p>
            <button type="button" disabled={!portal.preferences.readAloud || !canSpeak} onClick={() => speak('Ama Llulla. Lectura de prueba de accesibilidad.', speechLang)}>Probar lectura en voz alta</button>
            {!canSpeak && <p>El navegador no ofrece síntesis de voz en este dispositivo.</p>}
          </section>
        </section>
      )}
    </div>
  )
}
