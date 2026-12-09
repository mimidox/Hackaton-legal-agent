import { useMemo, useState } from 'react'
import { demoUsers, readSession, readUsers, writeUsers } from '../data/auth.js'
import { readAdminState, recordAdminAction, writeAdminState } from '../data/adminStore.js'
import { removeRegisteredLawyer } from '../data/lawyerStore.js'
import { formatBs, formatAppointmentDate } from '../utils/format.js'
import { useI18n } from '../i18n.jsx'
import './AdminDashboard.css'

const sections = [
  ['dashboard', 'Dashboard'],
  ['users', 'Usuarios'],
  ['roles', 'Roles y permisos'],
  ['content', 'Contenido y negocio'],
  ['reports', 'Reportes'],
  ['security', 'Seguridad'],
  ['audit', 'Auditoría'],
  ['notifications', 'Notificaciones'],
  ['monitoring', 'Monitoreo'],
  ['settings', 'Configuración'],
  ['backups', 'Copias de seguridad'],
  ['support', 'Soporte'],
]

const permissionList = [
  'dashboard', 'users', 'roles', 'content', 'reports', 'security',
  'audit', 'notifications', 'monitoring', 'settings', 'backups', 'support',
]

const roles = ['admin', 'common', 'professional']

function safeUser(user) {
  return {
    id: user.id,
    role: user.role,
    status: user.status ?? 'active',
    verified: Boolean(user.verified),
    adminRoleKey: user.adminRoleKey ?? null,
  }
}

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportCsv(filename, rows) {
  if (!rows.length) return
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
  const csv = [
    columns.map(quote).join(','),
    ...rows.map((row) => columns.map((key) => {
      const value = row[key]
      return quote(typeof value === 'object' && value !== null ? JSON.stringify(value) : value)
    }).join(',')),
  ].join('\r\n')
  downloadFile(filename, `\uFEFF${csv}`, 'text/csv;charset=utf-8')
}

function getLocalDate(value) {
  return typeof value === 'string' ? value.slice(0, 10) : ''
}

export default function AdminDashboard({
  user,
  usage = { questions: 0, matches: 0 },
  appointments = [],
  lawyers = [],
  registeredLawyers = [],
  onRegisteredChange,
  onCancelAppointment,
  onRestoreBackup,
  onLogout,
  logoutError = '',
}) {
  const { locale } = useI18n()
  const [admin, setAdmin] = useState(readAdminState)
  const [users, setUsers] = useState(readUsers)
  const [section, setSection] = useState('dashboard')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState('all')
  const [userStatusFilter, setUserStatusFilter] = useState('all')
  const [userDraft, setUserDraft] = useState(null)
  const [deleteUserId, setDeleteUserId] = useState(null)
  const [resetNotice, setResetNotice] = useState('')
  const [userActivityId, setUserActivityId] = useState(null)
  const [newRoleName, setNewRoleName] = useState('')
  const [roleDraft, setRoleDraft] = useState(null)
  const [selectedLawyers, setSelectedLawyers] = useState([])
  const [contentDraft, setContentDraft] = useState({ id: '', title: '', category: '', status: 'pendiente' })
  const [categoryDraft, setCategoryDraft] = useState('')
  const [importText, setImportText] = useState('')
  const [reportType, setReportType] = useState('users')
  const [reportStart, setReportStart] = useState('')
  const [reportEnd, setReportEnd] = useState('')
  const [notificationDraft, setNotificationDraft] = useState({ recipient: 'all', message: '' })
  const [templateDraft, setTemplateDraft] = useState(admin.templates[0] ?? { id: '', name: '', subject: '', body: '' })
  const [incidentDraft, setIncidentDraft] = useState('')
  const [ticketDraft, setTicketDraft] = useState({ subject: '', email: '', message: '' })
  const [restoreId, setRestoreId] = useState(null)

  function audit(action, entity, before = null, after = null) {
    const event = recordAdminAction({
      actor: user,
      action,
      entity,
      before,
      after,
    })
    setAdmin(readAdminState())
    return event
  }

  function saveAdmin(patch, action, entity, before = null, after = null) {
    const next = { ...admin, ...patch }
    try {
      writeAdminState(next)
      setAdmin(next)
      if (action) audit(action, entity, before, after)
      setNotice('Cambios guardados en esta demostración local.')
    } catch {
      setNotice('No se pudieron guardar los cambios en el almacenamiento local.')
    }
  }

  function saveUsers(nextUsers, action, before = null, after = null) {
    try {
      writeUsers(nextUsers)
      setUsers(nextUsers)
      if (action) audit(action, 'usuarios', before, after)
      setNotice('Cambios guardados en esta demostración local.')
    } catch {
      setNotice('No se pudieron guardar los usuarios en el almacenamiento local.')
    }
  }

  function handleUserSubmit(event) {
    event.preventDefault()
    const editing = Boolean(userDraft.id)
    const email = userDraft.email.trim().toLowerCase()
    if (users.some((candidate) => candidate.email.toLowerCase() === email && candidate.id !== userDraft.id)) {
      setNotice('Ya existe una cuenta con ese correo.')
      return
    }

    if (editing) {
      const before = users.find((candidate) => candidate.id === userDraft.id)
      const selectedRole = userDraft.role
      const next = users.map((candidate) => candidate.id === userDraft.id
        ? {
          ...candidate,
          name: userDraft.name.trim(),
          email,
          role: roles.includes(selectedRole) ? selectedRole : candidate.role,
          adminRoleKey: selectedRole,
        }
        : candidate)
      saveUsers(next, 'Editar usuario', safeUser(before), safeUser(next.find((candidate) => candidate.id === userDraft.id)))
    } else {
      const newUser = {
        id: `admin-user-${Date.now().toString(36)}`,
        name: userDraft.name.trim(),
        email,
        password: userDraft.password,
        role: userDraft.role,
        status: 'active',
        verified: false,
        createdAt: new Date().toISOString(),
      }
      if (!newUser.name || !newUser.password) {
        setNotice('Completa el nombre y la contraseña inicial.')
        return
      }
      saveUsers([...users, newUser], 'Crear usuario', null, safeUser(newUser))
    }
    setUserDraft(null)
  }

  function updateUser(userId, changes, action) {
    const before = users.find((candidate) => candidate.id === userId)
    if (!before) return
    if (userId === user?.id && changes.status && changes.status !== 'active') {
      setNotice('No puedes desactivar tu propia sesión administrativa.')
      return
    }
    const next = users.map((candidate) => candidate.id === userId ? { ...candidate, ...changes } : candidate)
    saveUsers(next, action, safeUser(before), safeUser(next.find((candidate) => candidate.id === userId)))
  }

  function deleteRole(role) {
    const updatedUsers = users.map((target) => target.adminRoleKey === role.key
      ? { ...target, adminRoleKey: target.role }
      : target)
    if (updatedUsers.some((target, index) => target !== users[index])) {
      saveUsers(updatedUsers)
    }
    saveAdmin(
      { roles: admin.roles.filter((item) => item.key !== role.key) },
      'Eliminar rol',
      `rol:${role.key}`,
      role,
      { deleted: true },
    )
  }

  function resetPassword(target) {
    const tempPassword = `Demo-${Math.random().toString(36).slice(2, 8)}-9A`
    const next = users.map((candidate) => candidate.id === target.id
      ? { ...candidate, password: tempPassword }
      : candidate)
    saveUsers(next, 'Restablecer contraseña (simulado)', { id: target.id }, { reset: true })
    setResetNotice(`${target.email} · clave temporal: ${tempPassword}. Guárdala ahora; no se envía por correo.`)
  }

  function deleteUser(target) {
    if (demoUsers.some((demo) => demo.id === target.id) || target.id === user?.id) {
      setNotice('Las cuentas demo y la sesión administrativa actual no se pueden eliminar.')
      return
    }
    saveUsers(users.filter((candidate) => candidate.id !== target.id), 'Eliminar usuario', safeUser(target), null)
    setDeleteUserId(null)
  }

  function saveRole(event) {
    event.preventDefault()
    const key = roleDraft?.key ?? `custom-${Date.now().toString(36)}`
    const existing = admin.roles.find((role) => role.key === key)
    const role = { key, name: roleDraft.name.trim(), permissions: roleDraft.permissions, builtIn: Boolean(existing?.builtIn) }
    if (!role.name) return
    const nextRoles = existing
      ? admin.roles.map((item) => item.key === key ? role : item)
      : [...admin.roles, role]
    saveAdmin({ roles: nextRoles }, existing ? 'Editar rol' : 'Crear rol', `rol:${key}`, existing, role)
    setRoleDraft(null)
    setNewRoleName('')
  }

  function setLawyerApproval(lawyerId, status) {
    saveAdmin({
      contentStatus: { ...admin.contentStatus, [lawyerId]: status },
    }, status === 'approved' ? 'Aprobar perfil (simulado)' : 'Rechazar perfil (simulado)', `abogado:${lawyerId}`, admin.contentStatus[lawyerId] ?? 'pending', status)
  }

  function bulkLawyerStatus(status) {
    if (!selectedLawyers.length) return
    const contentStatus = { ...admin.contentStatus }
    selectedLawyers.forEach((id) => { contentStatus[id] = status })
    saveAdmin({ contentStatus }, 'Operación masiva de perfiles', 'abogados', null, { ids: selectedLawyers, status })
    setSelectedLawyers([])
  }

  function saveContentRecord(event) {
    event.preventDefault()
    const editing = Boolean(contentDraft.id)
    const item = {
      ...contentDraft,
      id: contentDraft.id || `record-${Date.now().toString(36)}`,
      title: contentDraft.title.trim(),
      createdAt: contentDraft.createdAt || new Date().toISOString(),
    }
    if (!item.title) return
    const contentRecords = editing
      ? admin.contentRecords.map((record) => record.id === item.id ? item : record)
      : [item, ...admin.contentRecords]
    const auditSummary = ({ id, category, status }) => ({ id, category, status })
    saveAdmin(
    { contentRecords },
    editing ? 'Editar registro de contenido' : 'Crear registro de contenido',
    `registro:${item.id}`,
    editing ? auditSummary(contentDraft) : null,
    auditSummary(item),
    )
    setContentDraft({ id: '', title: '', category: '', status: 'pendiente' })
  }

  function importContent() {
    const records = importText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      .map((line) => {
        const [title, category = 'general'] = line.split(',').map((part) => part.trim())
        return {
          id: `import-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          category,
          status: 'pendiente',
          createdAt: new Date().toISOString(),
        }
      })
    if (!records.length) return
    saveAdmin({ contentRecords: [...records, ...admin.contentRecords] }, 'Importar CSV simulado', 'contenido', null, { imported: records.length })
    setImportText('')
  }

  function addCategory(event) {
    event.preventDefault()
    const category = categoryDraft.trim()
    if (!category || admin.categories.includes(category)) return
    saveAdmin({ categories: [...admin.categories, category] }, 'Crear categoría', 'categorías', null, category)
    setCategoryDraft('')
  }

  function createNotification(event) {
    event.preventDefault()
    if (!notificationDraft.message.trim()) return
    const sent = {
      id: `notice-${Date.now().toString(36)}`,
      recipient: notificationDraft.recipient,
      message: notificationDraft.message.trim(),
      status: 'simulada · no enviada',
      createdAt: new Date().toISOString(),
      actor: user?.name,
    }
    saveAdmin(
      { notifications: [sent, ...admin.notifications] },
      'Enviar notificación simulada',
      'notificación',
      null,
      { recipientType: sent.recipient === 'all' ? 'all' : 'individual', status: sent.status },
    )
    setNotificationDraft({ recipient: 'all', message: '' })
  }

  function saveTemplate(event) {
    event.preventDefault()
    const template = { ...templateDraft, id: templateDraft.id || `template-${Date.now().toString(36)}` }
    const templates = admin.templates.some((item) => item.id === template.id)
      ? admin.templates.map((item) => item.id === template.id ? template : item)
      : [...admin.templates, template]
    saveAdmin(
      { templates },
      'Guardar plantilla de correo simulada',
      `plantilla:${template.id}`,
      null,
      { id: template.id, name: template.name },
    )
  }

  function addAnnouncement(event) {
    event.preventDefault()
    if (!notificationDraft.message.trim()) return
    const announcement = { id: `announcement-${Date.now().toString(36)}`, message: notificationDraft.message.trim(), createdAt: new Date().toISOString() }
    saveAdmin({ announcements: [announcement, ...admin.announcements] }, 'Publicar anuncio simulado', 'anuncio', null, { published: true })
  }

  function saveSettings(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const settings = {
      ...admin.settings,
      appName: String(data.get('appName')),
      region: String(data.get('region')),
      commissionPercent: Number(data.get('commissionPercent')),
      retentionDays: Number(data.get('retentionDays')),
      passwordMinLength: Number(data.get('passwordMinLength')),
      maintenanceMode: data.get('maintenanceMode') === 'on',
    }
    saveAdmin({ settings }, 'Actualizar configuración simulada', 'configuración', admin.settings, settings)
  }

  function createTicket(event) {
    event.preventDefault()
    if (!ticketDraft.subject.trim() || !ticketDraft.message.trim()) return
    const ticket = { ...ticketDraft, id: `ticket-${Date.now().toString(36)}`, status: 'abierto', createdAt: new Date().toISOString() }
    saveAdmin({ tickets: [ticket, ...admin.tickets] }, 'Crear ticket de soporte simulado', `ticket:${ticket.id}`, null, { status: ticket.status })
    setTicketDraft({ subject: '', email: '', message: '' })
  }

  function createIncident(event) {
    event.preventDefault()
    if (!incidentDraft.trim()) return
    const incident = { id: `incident-${Date.now().toString(36)}`, description: incidentDraft.trim(), status: 'abierto', createdAt: new Date().toISOString() }
    saveAdmin({ incidents: [incident, ...admin.incidents] }, 'Registrar incidente de seguridad simulado', incident.id, null, { status: incident.status })
    setIncidentDraft('')
  }

  function createBackup() {
    const snapshot = {
      id: `backup-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      appointments,
      registeredLawyers,
      categories: admin.categories,
      contentRecords: admin.contentRecords,
      contentStatus: admin.contentStatus,
      roles: admin.roles,
      settings: admin.settings,
      backupSchedule: admin.backupSchedule,
    }
    const backups = [{ id: snapshot.id, createdAt: snapshot.createdAt, snapshot }, ...admin.backups]
    saveAdmin({ backups }, 'Crear copia de seguridad local', snapshot.id, null, { records: appointments.length + registeredLawyers.length })
    downloadFile(`${snapshot.id}.json`, JSON.stringify(snapshot, null, 2), 'application/json')
  }

  function restoreBackup(backup) {
    try {
      const snapshot = backup.snapshot
      if (
        !Array.isArray(snapshot?.appointments)
        || !Array.isArray(snapshot?.registeredLawyers)
        || !Array.isArray(snapshot?.categories)
        || snapshot.categories.some((category) => typeof category !== 'string')
        || !Array.isArray(snapshot?.contentRecords)
        || !Array.isArray(snapshot?.roles)
        || snapshot.roles.some((role) => (
          !role
          || typeof role.key !== 'string'
          || typeof role.name !== 'string'
          || !Array.isArray(role.permissions)
        ))
        || !snapshot?.contentStatus
        || typeof snapshot.contentStatus !== 'object'
        || Array.isArray(snapshot.contentStatus)
        || !snapshot?.settings
        || typeof snapshot?.settings !== 'object'
        || Array.isArray(snapshot.settings)
        || !snapshot.settings.features
        || typeof snapshot.settings.features !== 'object'
        || Array.isArray(snapshot.settings.features)
      ) {
        throw new Error('invalid backup')
      }
      onRestoreBackup?.(backup.snapshot)
      const next = {
        ...admin,
        categories: snapshot.categories,
        contentRecords: snapshot.contentRecords,
        contentStatus: snapshot.contentStatus,
        roles: snapshot.roles,
        settings: snapshot.settings,
        backupSchedule: snapshot.backupSchedule ?? admin.backupSchedule,
      }
      saveAdmin(next, 'Restaurar copia local', backup.id, null, { restored: true })
      setRestoreId(null)
    } catch {
      setNotice('No se pudo restaurar el respaldo. Los datos no tienen un formato válido.')
    }
  }

  const activeUsers = users.filter((item) => (item.status ?? 'active') === 'active')
  const inactiveUsers = users.length - activeUsers.length
  const currentMonth = new Date().toISOString().slice(0, 7)
  const newUsersThisMonth = users.filter((item) => item.createdAt?.slice(0, 7) === currentMonth).length
  const monthlyAppointments = appointments.filter(
    (appointment) => (appointment.paidAt || appointment.createdAt || '').slice(0, 7) === currentMonth,
  )
  const monthlyGross = monthlyAppointments.reduce((total, appointment) => total + appointment.price, 0)
  const monthlyRefunds = monthlyAppointments.reduce((total, appointment) => total + (appointment.refundAmount || 0), 0)
  const monthlyNet = monthlyGross - monthlyRefunds
  const monthlyCommission = monthlyAppointments.reduce(
    (total, appointment) => total + (appointment.commission || 0) - (appointment.refundedCommission || 0),
    0,
  )
  const monthlyProfessionalNet = monthlyAppointments.reduce(
    (total, appointment) => total + (appointment.lawyerReceives || 0) - (appointment.refundedProfessionalAmount || 0),
    0,
  )
  const onlineSession = readSession()

  const activityEvents = useMemo(() => [
    ...admin.audit,
    ...admin.loginEvents,
    ...admin.notifications,
    ...appointments.map((item) => ({ ...item, action: 'Cita registrada', createdAt: item.createdAt })),
  ].filter((event) => event.createdAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [admin, appointments])
  const activityLastWeek = useMemo(() => {
    const counts = Array(7).fill(0)
    const today = new Date()
    activityEvents.forEach((event) => {
      const eventDate = new Date(event.createdAt)
      const daysAgo = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate())) / 86400000)
      if (daysAgo >= 0 && daysAgo < 7) counts[6 - daysAgo] += 1
    })
    return counts
  }, [activityEvents])
  const maxActivity = Math.max(1, ...activityLastWeek)
  const failedToday = admin.loginEvents.filter((item) => !item.success && getLocalDate(item.createdAt) === getLocalDate(new Date().toISOString())).length

  const filteredUsers = users.filter((item) => {
    const matchesText = `${item.name} ${item.email}`.toLowerCase().includes(search.toLowerCase())
    return matchesText
      && (userRoleFilter === 'all' || (item.adminRoleKey ?? item.role) === userRoleFilter)
      && (userStatusFilter === 'all' || (item.status ?? 'active') === userStatusFilter)
  })

  const reportRows = useMemo(() => {
    const source = reportType === 'users'
      ? users.map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        role: item.role,
        status: item.status ?? 'active',
        verified: Boolean(item.verified),
        date: item.createdAt,
      }))
      : reportType === 'appointments'
        ? appointments.map((item) => ({ id: item.id, lawyer: item.lawyerName, date: item.paidAt || item.createdAt, status: item.status, amount: item.price, refund: item.refundAmount || 0 }))
        : reportType === 'audit'
          ? admin.audit.map((item) => ({ ...item, date: item.createdAt }))
          : [...admin.loginEvents, ...admin.audit].map((item) => ({ ...item, date: item.createdAt }))
    return source.filter((item) => {
      const date = getLocalDate(item.date)
      return (!reportStart || date >= reportStart) && (!reportEnd || date <= reportEnd)
    })
  }, [reportType, users, appointments, admin, reportStart, reportEnd])

  function commitUserRole(target, value) {
    if (roles.includes(value)) {
      updateUser(target.id, { role: value, adminRoleKey: value }, 'Asignar rol')
    } else {
      updateUser(target.id, { adminRoleKey: value }, 'Asignar rol administrativo simulado')
    }
  }

  function updateStatus(status, entity, id, patch) {
    saveAdmin({ [entity]: admin[entity].map((item) => item.id === id ? { ...item, ...patch, status } : item) }, 'Actualizar estado', `${entity}:${id}`, null, { status })
  }

  const savedLawyerIds = new Set(registeredLawyers.map((lawyer) => lawyer.id))
  const selectableUserRoles = userDraft?.id
    ? admin.roles
    : admin.roles.filter((role) => roles.includes(role.key))

  return (
    <div className="admin-console">
      <header className="admin-console-header">
        <div>
          <h1>Panel de administración</h1>
          <p>Simulación local · {user?.name}</p>
        </div>
        <button type="button" onClick={onLogout}>Cerrar sesión</button>
      </header>

      <nav className="admin-console-tabs" aria-label="Módulos de administración">
        {sections.map(([key, label]) => (
          <button type="button" className={section === key ? 'admin-tab-active' : ''} key={key} onClick={() => { setSection(key); setNotice('') }}>
            {label}
          </button>
        ))}
      </nav>
      {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      {section === 'dashboard' && (
        <section className="admin-module">
          <h2>Dashboard principal</h2>
          <div className="admin-kpis">
            <article><strong>{users.length}</strong><span>Usuarios registrados</span></article>
            <article><strong>{activeUsers.length}</strong><span>Usuarios activos</span></article>
            <article><strong>{inactiveUsers}</strong><span>Inactivos / bloqueados</span></article>
            <article><strong>{newUsersThisMonth}</strong><span>Nuevos este mes</span></article>
            <article><strong>{usage.questions}</strong><span>Consultas a Lulu</span></article>
            <article><strong>{appointments.length}</strong><span>Citas totales</span></article>
            <article><strong>{formatBs(monthlyNet, locale)}</strong><span>Ingresos netos este mes</span></article>
          </div>
          <section className="admin-panel admin-finance-summary">
            <h3>Flujo de dinero del mes · montos simulados</h3>
            <div><span>Pagos brutos</span><strong>{formatBs(monthlyGross, locale)}</strong></div>
            <div><span>Devoluciones</span><strong>− {formatBs(monthlyRefunds, locale)}</strong></div>
            <div><span>Ingreso neto</span><strong>{formatBs(monthlyNet, locale)}</strong></div>
            <div><span>Comisión neta de la plataforma</span><strong>{formatBs(monthlyCommission, locale)}</strong></div>
            <div><span>Pagado a profesionales, neto</span><strong>{formatBs(monthlyProfessionalNet, locale)}</strong></div>
            <small>{monthlyAppointments.length} citas del mes según la fecha de pago o creación.</small>
          </section>
          <section className="admin-panel">
            <h3>Actividad de los últimos 7 días</h3>
            <div className="admin-activity-chart" role="img" aria-label="Eventos diarios de actividad local">
              {activityLastWeek.map((count, index) => (
                <div className="admin-chart-day" key={index}>
                  <span>{count}</span>
                  <div><i style={{ height: `${Math.max(3, count / maxActivity * 80)}px` }} /></div>
                  <small>{new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(Date.now() - (6 - index) * 86400000))}</small>
                </div>
              ))}
            </div>
          </section>
          <div className="admin-two-columns">
            <section className="admin-panel">
              <h3>Alertas del sistema</h3>
              {failedToday > 0 && <p className="admin-alert">⚠ {failedToday} intentos fallidos hoy (registro local).</p>}
              {admin.settings.maintenanceMode && <p className="admin-alert">⚠ Modo mantenimiento activado (solo indicador demo).</p>}
              {failedToday === 0 && !admin.settings.maintenanceMode && <p>Sin alertas locales por ahora.</p>}
            </section>
            <section className="admin-panel">
              <h3>Actividad reciente</h3>
              {activityEvents.slice(0, 6).map((event) => (
                <p className="admin-activity-row" key={event.id}>
                  <span>{event.action || (event.success ? 'Inicio de sesión' : 'Intento fallido')}</span>
                  <time>{new Date(event.createdAt).toLocaleString(locale)}</time>
                </p>
              ))}
              {activityEvents.length === 0 && <p>Las acciones aparecerán aquí.</p>}
            </section>
          </div>
          <p className="admin-demo-disclaimer">KPIs y gráficas usan solo datos locales de esta demostración.</p>
        </section>
      )}

      {section === 'users' && (
        <section className="admin-module">
          <div className="admin-module-heading">
            <h2>Gestión de usuarios</h2>
            <button type="button" onClick={() => setUserDraft({ name: '', email: '', password: '', role: 'common' })}>Crear usuario</button>
          </div>
          <div className="admin-toolbar">
            <input aria-label="Buscar usuario" placeholder="Buscar nombre o correo" value={search} onChange={(event) => setSearch(event.target.value)} />
            <select aria-label="Filtrar por rol" value={userRoleFilter} onChange={(event) => setUserRoleFilter(event.target.value)}>
              <option value="all">Todos los roles</option>
              {admin.roles.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}
            </select>
            <select aria-label="Filtrar por estado" value={userStatusFilter} onChange={(event) => setUserStatusFilter(event.target.value)}>
              <option value="all">Todos los estados</option>
              {['active', 'inactive', 'suspended', 'locked'].map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </div>
          {userDraft && (
            <form className="admin-form-grid" onSubmit={handleUserSubmit}>
              <label>Nombre<input required value={userDraft.name} onChange={(event) => setUserDraft({ ...userDraft, name: event.target.value })} /></label>
              <label>Correo<input required type="email" value={userDraft.email} onChange={(event) => setUserDraft({ ...userDraft, email: event.target.value })} /></label>
              {!userDraft.id && <label>Contraseña inicial<input required minLength={6} value={userDraft.password} onChange={(event) => setUserDraft({ ...userDraft, password: event.target.value })} /></label>}
              <label>Rol<select value={userDraft.role} onChange={(event) => setUserDraft({ ...userDraft, role: event.target.value })}>{selectableUserRoles.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}</select></label>
              <div className="admin-form-actions"><button type="submit">Guardar</button><button type="button" onClick={() => setUserDraft(null)}>Cancelar</button></div>
            </form>
          )}
          {resetNotice && <p className="admin-notice" role="status">{resetNotice} Restablecimiento simulado.</p>}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Verificación</th><th>Sesión local</th><th>Acciones</th></tr></thead>
              <tbody>
                {filteredUsers.map((target) => (
                  <tr key={target.id}>
                    <td data-label="Usuario">{target.name}<small>{target.email}</small></td>
                    <td data-label="Rol">
                      <select value={target.adminRoleKey ?? target.role} onChange={(event) => commitUserRole(target, event.target.value)} aria-label={`Rol ${target.email}`}>
                        {admin.roles.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}
                      </select>
                    </td>
                    <td data-label="Estado">
                      <select value={target.status ?? 'active'} onChange={(event) => updateUser(target.id, { status: event.target.value }, 'Cambiar estado de usuario')} aria-label={`Estado ${target.email}`}>
                        {['active', 'inactive', 'suspended', 'locked'].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </td>
                    <td data-label="Verificación"><button type="button" onClick={() => updateUser(target.id, { verified: !target.verified }, 'Cambiar verificación')}>{target.verified ? '✓ Verificada' : 'Verificar'}</button></td>
                    <td data-label="Sesión local">{onlineSession?.id === target.id ? 'Activa en este navegador' : 'Sin sesión local'}</td>
                    <td className="admin-row-actions" data-label="Acciones">
                      <button type="button" onClick={() => setUserDraft({ ...target, role: target.adminRoleKey ?? target.role })}>Editar</button>
                      <button type="button" onClick={() => resetPassword(target)}>Restablecer contraseña</button>
                      <button type="button" onClick={() => setUserActivityId(userActivityId === target.id ? null : target.id)}>Actividad</button>
                      {!demoUsers.some((demo) => demo.id === target.id) && target.id !== user?.id && (
                        deleteUserId === target.id
                          ? <button type="button" onClick={() => deleteUser(target)}>Confirmar eliminación</button>
                          : <button type="button" onClick={() => setDeleteUserId(target.id)}>Eliminar</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {userActivityId && (
            <section className="admin-panel">
              <h3>Historial local · {users.find((item) => item.id === userActivityId)?.email}</h3>
              {admin.loginEvents.filter((event) => event.email === users.find((item) => item.id === userActivityId)?.email).slice(0, 10).map((event) => (
                <p key={event.id}>{new Date(event.createdAt).toLocaleString(locale)} · {event.success ? 'Acceso correcto' : `Fallido: ${event.reason}`}</p>
              ))}
            </section>
          )}
          <p className="admin-demo-disclaimer">Usuarios y contraseñas se almacenan localmente; no es un sistema de identidad seguro.</p>
        </section>
      )}

      {section === 'roles' && (
        <section className="admin-module">
          <h2>Gestión de roles y permisos (RBAC)</h2>
          <p className="admin-demo-disclaimer">Los roles predefinidos controlan los tres perfiles demo. Los roles personalizados son metadatos locales y no crean permisos de servidor.</p>
          <form className="admin-role-form" onSubmit={saveRole}>
            <label>Nombre de rol<input required value={roleDraft?.name ?? newRoleName} onChange={(event) => roleDraft ? setRoleDraft({ ...roleDraft, name: event.target.value }) : setNewRoleName(event.target.value)} /></label>
            <button type="button" onClick={() => setRoleDraft({ name: newRoleName, permissions: [] })}>Permisos</button>
            {roleDraft && (
              <div className="admin-permission-grid">
                {permissionList.map((permission) => (
                  <label key={permission}><input type="checkbox" checked={roleDraft.permissions.includes(permission)} onChange={(event) => setRoleDraft({ ...roleDraft, permissions: event.target.checked ? [...roleDraft.permissions, permission] : roleDraft.permissions.filter((item) => item !== permission) })} />{permission}</label>
                ))}
              </div>
            )}
            {roleDraft && <div className="admin-form-actions"><button type="submit">Guardar rol</button><button type="button" onClick={() => setRoleDraft(null)}>Cancelar</button></div>}
          </form>
          <div className="admin-role-list">
            {admin.roles.map((role) => (
              <article className="admin-panel" key={role.key}>
                <div className="admin-module-heading">
                  <strong>{role.name} {role.builtIn && <small>predefinido</small>}</strong>
                  <div>
                    <button type="button" onClick={() => setRoleDraft({ ...role, permissions: [...role.permissions] })}>Editar</button>
                    {!role.builtIn && <button type="button" onClick={() => deleteRole(role)}>Eliminar</button>}
                  </div>
                </div>
                <p>{role.permissions.join(' · ') || 'Sin permisos asignados'}</p>
                <div className="admin-role-assignment">
                  {users.filter((target) => target.role === role.key || target.adminRoleKey === role.key).map((target) => <span key={target.id}>{target.name}</span>)}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {section === 'content' && (
        <section className="admin-module">
          <h2>Gestión de contenido y negocio</h2>
          <section className="admin-panel">
            <div className="admin-module-heading"><h3>Perfiles de abogados</h3><div>
              <button type="button" disabled={!selectedLawyers.length} onClick={() => bulkLawyerStatus('approved')}>Aprobar seleccionados</button>
              <button type="button" disabled={!selectedLawyers.length} onClick={() => bulkLawyerStatus('rejected')}>Rechazar seleccionados</button>
            </div></div>
            <div className="admin-table-wrap"><table className="admin-table">
              <thead><tr><th></th><th>Profesional</th><th>Especialidad / tarifa</th><th>Estado demo</th><th>Acciones</th></tr></thead>
              <tbody>{lawyers.map((lawyer) => {
                const status = admin.contentStatus[lawyer.id] ?? (lawyer.isNew ? 'pending' : 'approved')
                return <tr key={lawyer.id}>
                  <td data-label="Seleccionar"><input type="checkbox" checked={selectedLawyers.includes(lawyer.id)} onChange={(event) => setSelectedLawyers(event.target.checked ? [...selectedLawyers, lawyer.id] : selectedLawyers.filter((id) => id !== lawyer.id))} /></td>
                  <td data-label="Profesional">{lawyer.name}<small>{lawyer.matricula}</small></td>
                  <td data-label="Especialidad / tarifa">{lawyer.priceAmount} Bs.</td>
                  <td data-label="Estado demo">{status}</td>
                  <td className="admin-row-actions" data-label="Acciones">
                    <button type="button" onClick={() => setLawyerApproval(lawyer.id, 'approved')}>Aprobar</button>
                    <button type="button" onClick={() => setLawyerApproval(lawyer.id, 'rejected')}>Rechazar</button>
                    {savedLawyerIds.has(lawyer.id) && <button type="button" onClick={() => {
                      try {
                        onRegisteredChange?.(removeRegisteredLawyer(lawyer.id, registeredLawyers))
                      } catch {
                        setNotice('No se pudo eliminar el perfil del almacenamiento local.')
                      }
                    }}>Eliminar perfil</button>}
                  </td>
                </tr>
              })}</tbody>
            </table></div>
          </section>
          <section className="admin-panel">
            <h3>Categorías</h3>
            <form className="admin-inline-form" onSubmit={addCategory}><input value={categoryDraft} onChange={(event) => setCategoryDraft(event.target.value)} placeholder="Nueva categoría" /><button type="submit">Agregar</button></form>
            <div className="admin-chip-list">{admin.categories.map((category) => <span key={category}>{category}<button type="button" aria-label={`Eliminar ${category}`} onClick={() => saveAdmin({ categories: admin.categories.filter((item) => item !== category) }, 'Eliminar categoría', category, category, null)}>×</button></span>)}</div>
          </section>
          <section className="admin-panel">
            <h3>Registros de contenido (CRUD local)</h3>
            <form className="admin-inline-form" onSubmit={saveContentRecord}>
              <input required value={contentDraft.title} onChange={(event) => setContentDraft({ ...contentDraft, title: event.target.value })} placeholder="Título del registro" />
              <select value={contentDraft.category} onChange={(event) => setContentDraft({ ...contentDraft, category: event.target.value })}><option value="">Categoría</option>{admin.categories.map((category) => <option key={category} value={category}>{category}</option>)}</select>
              <select value={contentDraft.status} onChange={(event) => setContentDraft({ ...contentDraft, status: event.target.value })}><option value="pendiente">Pendiente</option><option value="aprobado">Aprobado</option><option value="rechazado">Rechazado</option></select>
              <button type="submit">{contentDraft.id ? 'Guardar edición' : 'Crear registro'}</button>
            </form>
            {admin.contentRecords.map((record) => <div className="admin-content-row" key={record.id}>
              <span>{record.title} · {record.category || 'General'} · {record.status}</span>
              <button type="button" onClick={() => setContentDraft(record)}>Editar</button>
              <button type="button" onClick={() => saveAdmin({ contentRecords: admin.contentRecords.filter((item) => item.id !== record.id) }, 'Eliminar registro', `registro:${record.id}`, record, null)}>Eliminar</button>
            </div>)}
            <label className="admin-import-label">Importar CSV (una fila por registro: título,categoría)
              <textarea value={importText} onChange={(event) => setImportText(event.target.value)} />
            </label>
            <button type="button" onClick={importContent}>Importar datos</button>
            <button type="button" onClick={() => exportCsv('ama-llulla-contenido.csv', admin.contentRecords)}>Exportar CSV</button>
          </section>
          <section className="admin-panel">
            <h3>Citas y solicitudes</h3>
            {appointments.map((appointment) => <div className="admin-content-row" key={appointment.id}>
              <span>{appointment.lawyerName} · {formatAppointmentDate(appointment.appointmentDate, locale)} · {appointment.appointmentTime} · {appointment.status}</span>
              {appointment.status !== 'cancelada'
                ? <button type="button" onClick={() => {
                  try {
                    onCancelAppointment?.(appointment.id)
                    setNotice('Cita cancelada; devolución registrada en esta demostración local.')
                  } catch {
                    setNotice('No se pudo cancelar la cita.')
                  }
                }}>Cancelar y registrar devolución</button>
                : <span>Devolución: {formatBs(appointment.refundAmount || 0, locale)}</span>}
            </div>)}
          </section>
        </section>
      )}

      {section === 'reports' && (
        <section className="admin-module">
          <h2>Reportes y estadísticas</h2>
          <div className="admin-toolbar">
            <select value={reportType} onChange={(event) => setReportType(event.target.value)}>
              <option value="users">Usuarios</option><option value="appointments">Financiero / citas</option><option value="activity">Actividad</option><option value="audit">Auditoría</option>
            </select>
            <label>Desde<input type="date" value={reportStart} onChange={(event) => setReportStart(event.target.value)} /></label>
            <label>Hasta<input type="date" value={reportEnd} onChange={(event) => setReportEnd(event.target.value)} /></label>
            <button type="button" onClick={() => exportCsv(`ama-llulla-reporte-${reportType}.csv`, reportRows)}>Exportar CSV</button>
          </div>
          <p>Filas: {reportRows.length}. Exportación PDF/Excel no incluida en esta demo local.</p>
          <div className="admin-table-wrap"><table className="admin-table">
            <thead><tr><th>Fecha</th><th>Registro</th><th>Estado / detalle</th></tr></thead>
            <tbody>{reportRows.slice(0, 100).map((row, index) => <tr key={row.id ?? index}><td data-label="Fecha">{row.date ? new Date(row.date).toLocaleString(locale) : '—'}</td><td data-label="Registro">{row.name || row.lawyer || row.actorName || row.email || row.action || row.id}</td><td data-label="Estado / detalle">{row.status || row.role || row.success === false && row.reason || '—'}</td></tr>)}</tbody>
          </table></div>
        </section>
      )}

      {section === 'security' && (
        <section className="admin-module">
          <h2>Seguridad (simulación local)</h2>
          <section className="admin-panel">
            <h3>Autenticación</h3>
            <label className="admin-check"><input type="checkbox" checked={admin.settings.mfaEnabled} onChange={(event) => saveAdmin({ settings: { ...admin.settings, mfaEnabled: event.target.checked } }, 'Cambiar indicador MFA simulado', 'MFA', admin.settings.mfaEnabled, event.target.checked)} />Indicador MFA (solo visual, no implementa segundo factor)</label>
            <label>Longitud mínima de contraseña<input type="number" min="6" max="64" value={admin.settings.passwordMinLength} onChange={(event) => saveAdmin({ settings: { ...admin.settings, passwordMinLength: Number(event.target.value) } }, 'Cambiar política demo de contraseña', 'password policy')} /></label>
            <p>Intentos fallidos registrados: {admin.loginEvents.filter((item) => !item.success).length}</p>
          </section>
          <section className="admin-panel">
            <h3>Sesiones activas en este navegador</h3>
            {onlineSession ? <p>{onlineSession.name} · {onlineSession.email} · sesión local activa</p> : <p>No hay sesión local.</p>}
            {onlineSession && <button type="button" onClick={onLogout}>Revocar esta sesión y salir</button>}
            <p>La demo no puede consultar ni revocar sesiones de otros dispositivos.</p>
          </section>
          <section className="admin-panel">
            <h3>Historial de inicios de sesión</h3>
            {admin.loginEvents.slice(0, 20).map((event) => <p key={event.id}>{new Date(event.createdAt).toLocaleString(locale)} · {event.email} · {event.success ? 'correcto' : `fallido (${event.reason})`}</p>)}
          </section>
          <section className="admin-panel">
            <h3>Alertas e incidentes</h3>
            <form className="admin-inline-form" onSubmit={createIncident}><input value={incidentDraft} onChange={(event) => setIncidentDraft(event.target.value)} placeholder="Descripción del incidente" /><button type="submit">Registrar incidente</button></form>
            {admin.incidents.map((incident) => <div className="admin-content-row" key={incident.id}><span>{incident.description} · {incident.status}</span><button type="button" onClick={() => updateStatus('resuelto', 'incidents', incident.id, {})}>Resolver</button></div>)}
          </section>
        </section>
      )}

      {section === 'audit' && (
        <section className="admin-module">
          <div className="admin-module-heading"><h2>Auditoría</h2><button type="button" onClick={() => exportCsv('ama-llulla-auditoria.csv', admin.audit)}>Exportar CSV</button></div>
          <p>Registro local: actor, fecha, acción, valores no sensibles e IP no disponible.</p>
          <div className="admin-audit-list">
            {admin.audit.map((event) => <article className="admin-panel" key={event.id}>
              <strong>{event.action} · {event.entity}</strong>
              <span>{event.actorName} ({event.actorId}) · {new Date(event.createdAt).toLocaleString(locale)} · {event.ip}</span>
              {event.before !== null && <small>Antes: {JSON.stringify(event.before)}</small>}
              {event.after !== null && <small>Después: {JSON.stringify(event.after)}</small>}
            </article>)}
            {admin.audit.length === 0 && <p>Aún no hay acciones administrativas.</p>}
          </div>
        </section>
      )}

      {section === 'notifications' && (
        <section className="admin-module">
          <h2>Notificaciones y anuncios</h2>
          <form className="admin-panel admin-form-grid" onSubmit={createNotification}>
            <label>Destinatario<select value={notificationDraft.recipient} onChange={(event) => setNotificationDraft({ ...notificationDraft, recipient: event.target.value })}><option value="all">Todos los usuarios (simulado)</option>{users.map((target) => <option key={target.id} value={target.email}>{target.email}</option>)}</select></label>
            <label>Mensaje<textarea required value={notificationDraft.message} onChange={(event) => setNotificationDraft({ ...notificationDraft, message: event.target.value })} /></label>
            <button type="submit">Enviar notificación simulada</button>
            <button type="button" onClick={addAnnouncement}>Publicar como anuncio dentro de la app</button>
          </form>
          <form className="admin-panel admin-form-grid" onSubmit={saveTemplate}>
            <h3>Plantillas de correo (demo)</h3>
            <label>Plantilla<select value={templateDraft.id} onChange={(event) => setTemplateDraft(admin.templates.find((item) => item.id === event.target.value) ?? { id: '', name: '', subject: '', body: '' })}><option value="">Nueva plantilla</option>{admin.templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label>Nombre<input value={templateDraft.name} onChange={(event) => setTemplateDraft({ ...templateDraft, name: event.target.value })} /></label>
            <label>Asunto<input value={templateDraft.subject} onChange={(event) => setTemplateDraft({ ...templateDraft, subject: event.target.value })} /></label>
            <label>Contenido<textarea value={templateDraft.body} onChange={(event) => setTemplateDraft({ ...templateDraft, body: event.target.value })} /></label>
            <button type="submit">Guardar plantilla</button>
          </form>
          <section className="admin-panel"><h3>Historial de envíos</h3>{admin.notifications.map((item) => <p key={item.id}>{new Date(item.createdAt).toLocaleString(locale)} · {item.recipient} · {item.status} · {item.message}</p>)}</section>
          <section className="admin-panel"><h3>Anuncios</h3>{admin.announcements.map((item) => <p key={item.id}>{new Date(item.createdAt).toLocaleString(locale)} · {item.message}</p>)}</section>
        </section>
      )}

      {section === 'monitoring' && (
        <section className="admin-module">
          <h2>Monitoreo del sistema</h2>
          <p className="admin-demo-disclaimer">Esta aplicación es frontend local: no tiene API ni base de datos remota para consultar.</p>
          <div className="admin-monitor-grid">
            {[
              ['Aplicación web', 'Disponible en este navegador'],
              ['API', 'No configurada · demo'],
              ['Base de datos', 'No configurada · localStorage'],
              ['Mapas externos', 'Estado no verificable desde el panel'],
              ['Consumo de CPU / memoria', 'No disponible en esta demo'],
              ['Rendimiento', `${Math.round(performance.now())} ms desde la carga de esta vista`],
            ].map(([label, status]) => <article className="admin-panel" key={label}><strong>{label}</strong><span>{status}</span></article>)}
          </div>
          <section className="admin-panel"><h3>Errores conocidos</h3>{admin.loginEvents.filter((item) => !item.success).slice(0, 10).map((item) => <p key={item.id}>{item.createdAt} · {item.email} · {item.reason}</p>)}{admin.loginEvents.every((item) => item.success) && <p>Sin errores locales registrados.</p>}</section>
        </section>
      )}

      {section === 'settings' && (
        <section className="admin-module">
          <h2>Configuración general</h2>
          <form className="admin-panel admin-settings-form" onSubmit={saveSettings}>
            <label>Nombre de la aplicación<input name="appName" defaultValue={admin.settings.appName} /></label>
            <label>Comisión (%)<input name="commissionPercent" type="number" min="0" max="100" step="0.1" defaultValue={admin.settings.commissionPercent} /></label>
            <label>Configuración regional<input name="region" defaultValue={admin.settings.region} /></label>
            <label>Retención demo (días)<input name="retentionDays" type="number" min="1" defaultValue={admin.settings.retentionDays} /></label>
            <label>Política mínima de contraseña<input name="passwordMinLength" type="number" min="6" max="64" defaultValue={admin.settings.passwordMinLength} /></label>
            <label className="admin-check"><input name="maintenanceMode" type="checkbox" defaultChecked={admin.settings.maintenanceMode} />Modo mantenimiento (indicador local)</label>
            <fieldset><legend>Funcionalidades (flags demo)</legend>
              {Object.entries(admin.settings.features).map(([key, enabled]) => <label className="admin-check" key={key}><input type="checkbox" checked={enabled} onChange={(event) => saveAdmin({ settings: { ...admin.settings, features: { ...admin.settings.features, [key]: event.target.checked } } }, 'Cambiar feature flag', key, enabled, event.target.checked)} />{key}</label>)}
            </fieldset>
            <p>La configuración no se aplica a un servidor; las políticas de privacidad y retención son informativas.</p>
            <button type="submit">Guardar configuración</button>
          </form>
        </section>
      )}

      {section === 'backups' && (
        <section className="admin-module">
          <h2>Copias de seguridad</h2>
          <p className="admin-demo-disclaimer">Respaldos JSON guardados y descargados desde este navegador. No incluyen contraseñas ni sesiones.</p>
          <section className="admin-panel">
            <h3>Programación (simulada)</h3>
            <label className="admin-check"><input
              type="checkbox"
              checked={admin.backupSchedule?.enabled ?? false}
              onChange={(event) => saveAdmin({
                backupSchedule: { ...admin.backupSchedule, enabled: event.target.checked },
              }, 'Cambiar programación de respaldos', 'respaldos', admin.backupSchedule, { ...admin.backupSchedule, enabled: event.target.checked })}
            />Activar programación</label>
            <label>Frecuencia
              <select
                value={admin.backupSchedule?.frequency ?? 'manual'}
                onChange={(event) => saveAdmin({
                  backupSchedule: { ...admin.backupSchedule, frequency: event.target.value },
                }, 'Cambiar frecuencia de respaldos', 'respaldos', admin.backupSchedule, { ...admin.backupSchedule, frequency: event.target.value })}
              >
                <option value="manual">Manual</option>
                <option value="daily">Diaria</option>
                <option value="weekly">Semanal</option>
              </select>
            </label>
            <p>La programación no ejecuta respaldos automáticamente en esta demo.</p>
          </section>
          <button type="button" onClick={createBackup}>Crear y descargar respaldo</button>
          {admin.backups.map((backup) => (
            <article className="admin-panel admin-backup-row" key={backup.id}>
              <div><strong>{backup.id}</strong><span>{new Date(backup.createdAt).toLocaleString(locale)}</span></div>
              <button type="button" onClick={() => downloadFile(`${backup.id}.json`, JSON.stringify(backup.snapshot, null, 2), 'application/json')}>Descargar</button>
              {restoreId === backup.id
                ? <><button type="button" onClick={() => restoreBackup(backup)}>Confirmar restauración</button><button type="button" onClick={() => setRestoreId(null)}>Cancelar</button></>
                : <button type="button" onClick={() => setRestoreId(backup.id)}>Restaurar</button>}
            </article>
          ))}
          {admin.backups.length === 0 && <p>No hay respaldos locales.</p>}
        </section>
      )}

      {section === 'support' && (
        <section className="admin-module">
          <h2>Soporte y tickets</h2>
          <form className="admin-panel admin-form-grid" onSubmit={createTicket}>
            <label>Asunto<input required value={ticketDraft.subject} onChange={(event) => setTicketDraft({ ...ticketDraft, subject: event.target.value })} /></label>
            <label>Correo<input type="email" value={ticketDraft.email} onChange={(event) => setTicketDraft({ ...ticketDraft, email: event.target.value })} /></label>
            <label>Consulta / reclamo<textarea required value={ticketDraft.message} onChange={(event) => setTicketDraft({ ...ticketDraft, message: event.target.value })} /></label>
            <button type="submit">Crear ticket demo</button>
          </form>
          {admin.tickets.map((ticket) => <article className="admin-panel admin-content-row" key={ticket.id}>
            <div><strong>{ticket.subject}</strong><span>{ticket.email || 'Sin correo'} · {ticket.message}</span></div>
            <select value={ticket.status} onChange={(event) => updateStatus(event.target.value, 'tickets', ticket.id, {})}><option value="abierto">Abierto</option><option value="en_proceso">En proceso</option><option value="resuelto">Resuelto</option></select>
          </article>)}
          {admin.tickets.length === 0 && <p>No hay tickets demo registrados.</p>}
        </section>
      )}
    </div>
  )
}
