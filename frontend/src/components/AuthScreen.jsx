import { useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { createUser, signIn } from '../data/auth.js'

export default function AuthScreen({ onAuthenticated }) {
  const { t } = useI18n()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('common')

  function submit(event) {
    event.preventDefault()
    setError('')
    if (creating && password.length < 6) {
      setError(t('auth.passwordShort'))
      return
    }

    try {
      const result = creating
        ? createUser({ name, email, password, role })
        : signIn(email, password)
      if (result.error) {
        setError(t(result.error))
        return
      }
      onAuthenticated(result.user)
    } catch {
      setError(t('auth.storageError'))
    }
  }

  function toggleMode() {
    setCreating((current) => !current)
    setError('')
  }

  return (
    <div className="welcome-overlay auth-overlay" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <section className="welcome-card auth-card">
        <div className="auth-mark" aria-hidden="true">⚖️</div>
        <h1 id="auth-title">{t(creating ? 'auth.createTitle' : 'auth.loginTitle')}</h1>
        <p className="welcome-tagline">{t('auth.subtitle')}</p>

        <form className="auth-form" onSubmit={submit}>
          {creating && (
            <label>
              {t('auth.name')}
              <input autoComplete="name" required value={name} onChange={(event) => setName(event.target.value)} />
            </label>
          )}
          <label>
            {t('auth.email')}
            <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            {t('auth.password')}
            <input type="password" autoComplete={creating ? 'new-password' : 'current-password'} required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {creating && (
            <label>
              {t('auth.role')}
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="common">{t('auth.role.common')}</option>
                <option value="professional">{t('auth.role.professional')}</option>
                <option value="admin">{t('auth.role.admin')}</option>
              </select>
            </label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="appointment-primary-button" type="submit">
            {t(creating ? 'auth.createButton' : 'auth.loginButton')}
          </button>
        </form>

        {!creating && (
          <div className="auth-demo-credentials">
            <strong>{t('auth.demoTitle')}</strong>
            <span>{t('auth.demoAdmin')}: admin@ama-llulla.demo</span>
            <span>{t('auth.demoCommon')}: usuario@ama-llulla.demo</span>
            <span>{t('auth.demoProfessional')}: abogado@ama-llulla.demo</span>
            <span>{t('auth.demoPassword')}: Admin123</span>
          </div>
        )}

        <button className="auth-switch" type="button" onClick={toggleMode}>
          {t(creating ? 'auth.haveAccount' : 'auth.needAccount')}
        </button>
      </section>
    </div>
  )
}
