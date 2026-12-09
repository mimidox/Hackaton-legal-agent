import { deleteAdminLoginEvents, recordAdminLogin } from './adminStore.js'

const usersKey = 'ama-llulla-users'
const sessionKey = 'ama-llulla-session'
const deletedUsersKey = 'ama-llulla-deleted-users'

export const demoUsers = [
  {
    id: 'demo-admin',
    name: 'Administración',
    email: 'admin@ama-llulla.demo',
    password: 'Admin123',
    role: 'admin',
    status: 'active',
    verified: true,
    createdAt: '2026-01-01T09:00:00.000Z',
  },
  {
    id: 'demo-common',
    name: 'Usuario demo',
    email: 'usuario@ama-llulla.demo',
    password: 'Admin123',
    role: 'common',
    status: 'active',
    verified: true,
    createdAt: '2026-01-01T09:00:00.000Z',
  },
  {
    id: 'demo-professional',
    name: 'Dra. María Quispe',
    email: 'abogado@ama-llulla.demo',
    password: 'Admin123',
    role: 'professional',
    lawyerId: 1,
    status: 'active',
    verified: true,
    createdAt: '2026-01-01T09:00:00.000Z',
  },
]

const roles = new Set(['admin', 'common', 'professional'])

function isUser(value) {
  return value
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.email === 'string'
    && typeof value.password === 'string'
    && roles.has(value.role)
    && (value.status === undefined || ['active', 'inactive', 'suspended', 'locked'].includes(value.status))
}

function isSessionUser(value) {
  return value
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && typeof value.email === 'string'
    && roles.has(value.role)
}

function withoutPassword({ password, ...user }) {
  return user
}

export function readUsers() {
  let savedUsers = []
  let deletedDemoIds = []
  try {
    const stored = window.localStorage.getItem(usersKey)
    const parsedUsers = stored ? JSON.parse(stored) : []
    savedUsers = Array.isArray(parsedUsers) ? parsedUsers.filter(isUser) : []
  } catch {
    savedUsers = []
  }
  try {
    const parsedDeletedIds = JSON.parse(window.localStorage.getItem(deletedUsersKey))
    deletedDemoIds = Array.isArray(parsedDeletedIds) ? parsedDeletedIds : []
  } catch {
    deletedDemoIds = []
  }

  const savedById = new Map(savedUsers.map((user) => [user.id, user]))
  const demoIds = new Set(demoUsers.map((user) => user.id))
  return [
    ...demoUsers
      .filter((user) => !deletedDemoIds.includes(user.id))
      .map((user) => ({ ...user, ...savedById.get(user.id) })),
    ...savedUsers.filter((user) => !demoIds.has(user.id)),
  ]
}

export function readSession() {
  try {
    const value = JSON.parse(window.localStorage.getItem(sessionKey))
    return isSessionUser(value) ? value : null
  } catch {
    return null
  }
}

export function signIn(email, password) {
  const candidate = readUsers().find(
    (user) => user.email.toLowerCase() === email.trim().toLowerCase(),
  )
  if (!candidate || candidate.password !== password) {
    recordAdminLogin({ email, success: false, reason: 'Credenciales inválidas' })
    return { error: 'auth.invalidCredentials' }
  }
  if ((candidate.status ?? 'active') !== 'active') {
    recordAdminLogin({ email, success: false, reason: `Cuenta ${candidate.status}` })
    return { error: 'auth.accountDisabled' }
  }

  const sessionUser = withoutPassword(candidate)
  window.localStorage.setItem(sessionKey, JSON.stringify(sessionUser))
  recordAdminLogin({ email, success: true })
  return { user: sessionUser, error: '' }
}

export function writeUsers(users) {
  window.localStorage.setItem(usersKey, JSON.stringify(users))
}

export function updateUserProfile(userId, { name, email }) {
  const normalizedName = String(name || '').trim()
  const normalizedEmail = String(email || '').trim().toLowerCase()
  if (!normalizedName || !normalizedEmail) return { error: 'Completa tu nombre y correo.' }

  const users = readUsers()
  if (users.some((user) => user.id !== userId && user.email.toLowerCase() === normalizedEmail)) {
    return { error: 'Ya existe una cuenta con ese correo.' }
  }
  const next = users.map((user) => user.id === userId
    ? { ...user, name: normalizedName, email: normalizedEmail }
    : user)
  const updated = next.find((user) => user.id === userId)
  if (!updated) return { error: 'No se encontró la cuenta.' }

  writeUsers(next)
  const sessionUser = withoutPassword(updated)
  if (readSession()?.id === userId) window.localStorage.setItem(sessionKey, JSON.stringify(sessionUser))
  return { user: sessionUser, error: '' }
}

export function changeUserPassword(userId, { currentPassword, newPassword }) {
  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return { error: 'La nueva contraseña debe tener al menos 6 caracteres.' }
  }
  const users = readUsers()
  const target = users.find((user) => user.id === userId)
  if (!target || target.password !== currentPassword) return { error: 'La contraseña actual no coincide.' }

  writeUsers(users.map((user) => user.id === userId ? { ...user, password: newPassword } : user))
  return { error: '' }
}

export function deleteUserAccount(userId) {
  const users = readUsers()
  const target = users.find((user) => user.id === userId)
  if (!target) throw new Error('No se encontró la cuenta.')

  deleteAdminLoginEvents(target.email)
  writeUsers(users.filter((user) => user.id !== userId))
  if (demoUsers.some((user) => user.id === userId)) {
    let deletedIds = []
    try {
      const stored = JSON.parse(window.localStorage.getItem(deletedUsersKey) || '[]')
      deletedIds = Array.isArray(stored) ? stored : []
    } catch {
      deletedIds = []
    }
    const nextDeletedIds = [...new Set([...deletedIds, userId])]
    window.localStorage.setItem(deletedUsersKey, JSON.stringify(nextDeletedIds))
  }
  if (readSession()?.id === userId) window.localStorage.removeItem(sessionKey)
}

export function createUser({ name, email, password, role }) {
  const users = readUsers()
  if (users.some((user) => user.email.toLowerCase() === email.trim().toLowerCase())) {
    return { error: 'auth.emailExists' }
  }
  if (!roles.has(role)) return { error: 'auth.invalidRole' }

  const user = {
    id: `user-${Date.now().toString(36)}`,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
    status: 'active',
    verified: false,
    createdAt: new Date().toISOString(),
  }
  writeUsers([...users, user])
  const sessionUser = withoutPassword(user)
  window.localStorage.setItem(sessionKey, JSON.stringify(sessionUser))
  return { user: sessionUser, error: '' }
}

export function signOut() {
  window.localStorage.removeItem(sessionKey)
}
