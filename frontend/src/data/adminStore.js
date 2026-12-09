const storageKey = 'ama-llulla-admin-console'

export const initialAdminState = {
  roles: [
    { key: 'admin', name: 'Administración', permissions: ['dashboard', 'users', 'roles', 'content', 'reports', 'security', 'audit', 'notifications', 'monitoring', 'settings', 'backups', 'support'], builtIn: true },
    { key: 'common', name: 'Persona común', permissions: ['chat', 'lawyers', 'appointments', 'map'], builtIn: true },
    { key: 'professional', name: 'Profesional', permissions: ['chat', 'appointments', 'map', 'profile'], builtIn: true },
  ],
  audit: [],
  loginEvents: [],
  notifications: [],
  tickets: [],
  incidents: [],
  backups: [],
  backupSchedule: { enabled: false, frequency: 'manual' },
  announcements: [],
  categories: ['familia', 'penal', 'laboral', 'civil', 'violencia'],
  contentStatus: {},
  contentRecords: [],
  templates: [{ id: 'welcome', name: 'Bienvenida', subject: 'Bienvenido a Ama Llulla', body: 'Gracias por usar Ama Llulla.' }],
  settings: {
    appName: 'Ama Llulla',
    region: 'es-BO',
    commissionPercent: 7,
    maintenanceMode: false,
    retentionDays: 365,
    mfaEnabled: false,
    passwordMinLength: 8,
    features: { chat: true, appointments: true, map: true, professionalDashboard: true },
  },
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function readAdminState() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey))
    if (!isRecord(stored)) return initialAdminState
    const state = {
      ...initialAdminState,
      ...stored,
      settings: {
        ...initialAdminState.settings,
        ...(isRecord(stored.settings) ? stored.settings : {}),
        features: {
          ...initialAdminState.settings.features,
          ...(isRecord(stored.settings?.features) ? stored.settings.features : {}),
        },
      },
    }
    for (const key of [
      'roles', 'audit', 'loginEvents', 'notifications', 'tickets', 'incidents',
      'backups', 'announcements', 'categories', 'contentRecords',
    ]) {
      if (!Array.isArray(state[key])) state[key] = initialAdminState[key]
    }
    if (!isRecord(state.contentStatus)) state.contentStatus = {}
    return state
  } catch {
    return initialAdminState
  }
}

export function writeAdminState(state) {
  window.localStorage.setItem(storageKey, JSON.stringify(state))
}

export function recordAdminLogin({ email, success, reason = '' }) {
  const state = readAdminState()
  const event = {
    id: `login-${Date.now().toString(36)}`,
    email: String(email || '').trim().toLowerCase(),
    success,
    reason,
    createdAt: new Date().toISOString(),
    source: 'navegador local · demo',
  }
  writeAdminState({ ...state, loginEvents: [event, ...state.loginEvents].slice(0, 500) })
}

export function deleteAdminLoginEvents(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase()
  const state = readAdminState()
  writeAdminState({
    ...state,
    loginEvents: state.loginEvents.filter((event) => event.email !== normalizedEmail),
  })
}

export function recordAdminAction({ actor, action, entity, before = null, after = null }) {
  const state = readAdminState()
  const event = {
    id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    actorId: actor?.id ?? 'demo-admin',
    actorName: actor?.name ?? 'Administración',
    action,
    entity,
    before,
    after,
    createdAt: new Date().toISOString(),
    ip: 'No disponible · demo local',
  }
  writeAdminState({ ...state, audit: [event, ...state.audit].slice(0, 1000) })
  return event
}
