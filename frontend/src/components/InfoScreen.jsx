import { useState } from 'react'
import { useI18n } from '../i18n.jsx'
import { knowledgeBase } from '../lulu/knowledgeBase.js'
import { COMMISSION_RATE } from '../utils/format.js'
import { version } from '../../package.json'

const STORAGE_PREFIX = 'ama-llulla-'

// Base legal de la privacidad: las mismas citas verificadas que usa lulu.
// Bolivia no tiene una ley específica de protección de datos personales: no se cita ninguna.
const privacyCitations = knowledgeBase.find((topic) => topic.id === 'privacidad')?.citas ?? []

// label: clave de traducción (src/locales)
const storedItems = [
  { icon: '📅', label: 'info.stored.1' },
  { icon: '♥', label: 'info.stored.2' },
  { icon: '🌐', label: 'info.stored.3' },
  { icon: '⚖️', label: 'info.stored.4' },
  { icon: '💬', label: 'info.stored.5' },
]

const notStoredItems = [
  { icon: '💬', label: 'info.notStored.1' },
  { icon: '🎤', label: 'info.notStored.2' },
  { icon: '🪪', label: 'info.notStored.3' },
]

// Preguntas frecuentes: claves info.faq.N.q / info.faq.N.a
const faqs = [1, 2, 3, 4, 5, 6]
const commissionPercent = `${Math.round(COMMISSION_RATE * 100)} %`

export function clearLocalData() {
  const keys = []
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i)
    if (key?.startsWith(STORAGE_PREFIX)) keys.push(key)
  }
  keys.forEach((key) => window.localStorage.removeItem(key))
  return keys.length
}

export default function InfoScreen({ view, onBack, onClearAllData }) {
  const { t, language } = useI18n()
  const [cleared, setCleared] = useState(null)
  const [confirming, setConfirming] = useState(false)

  function handleClear() {
    let count = 0
    try {
      count = clearLocalData()
    } catch {
      count = 0
    }
    onClearAllData?.()
    setConfirming(false)
    setCleared(count)
  }

  return (
    <section className="info-screen">
      <button className="lawyer-back-button" type="button" onClick={onBack}>
        {t('common.backToProfile')}
      </button>

      {view === 'privacidad' ? (
        <>
          <div className="appointment-heading">
            <h2>{t('info.privacy.title')}</h2>
            <p>{t('info.privacy.intro')}</p>
          </div>

          <div className="info-card">
            <h3>{t('info.stored.title')}</h3>
            <ul className="info-list">
              {storedItems.map((item) => (
                <li key={item.label}><span aria-hidden="true">{item.icon}</span> {t(item.label)}</li>
              ))}
            </ul>
          </div>

          <div className="info-card">
            <h3>{t('info.notStored.title')}</h3>
            <ul className="info-list">
              {notStoredItems.map((item) => (
                <li key={item.label}><span aria-hidden="true">{item.icon}</span> {t(item.label)}</li>
              ))}
            </ul>
          </div>

          <div className="info-card">
            <h3>{t('info.legal.title')}</h3>
            <p className="info-muted">{t('info.legal.intro')}</p>
            {privacyCitations.map((cita) => (
              <div className="info-citation" key={cita.articulo}>
                <strong>{cita.norma} · {cita.articulo}</strong>
                <p>{cita.resumen_i18n?.[language] ?? cita.resumen}</p>
                <a href={cita.url} target="_blank" rel="noopener noreferrer">{t('lulu.fullNorm')}</a>
              </div>
            ))}
          </div>

          <div className="info-card">
            <h3>{t('info.clear.title')}</h3>
            <p className="info-muted">{t('info.clear.note')}</p>
            {cleared !== null ? (
              <p className="panel-verified" role="status">
                {t('info.cleared', { count: cleared })}
              </p>
            ) : confirming ? (
              <div className="panel-actions">
                <button type="button" className="lawyer-recheck-button" onClick={() => setConfirming(false)}>
                  {t('info.cancel')}
                </button>
                <button type="button" className="info-danger-button" onClick={handleClear}>
                  {t('info.confirmClear')}
                </button>
              </div>
            ) : (
              <button type="button" className="info-danger-button" onClick={() => setConfirming(true)}>
                {t('info.clearButton')}
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="appointment-heading">
            <h2>{t('info.help.title')}</h2>
            <p>{t('info.help.intro')}</p>
          </div>

          <div className="info-card">
            {faqs.map((n) => (
              <details className="info-faq" key={n}>
                <summary>{t(`info.faq.${n}.q`)}</summary>
                <p>{t(`info.faq.${n}.a`, { percent: commissionPercent })}</p>
              </details>
            ))}
          </div>

          <div className="info-card">
            <h3>{t('info.contact.title')}</h3>
            <p className="info-muted">{t('info.contact.line')}</p>
            <p className="info-muted">{t('info.contact.note')}</p>
          </div>

          <p className="info-version">{t('info.version', { version })}</p>
        </>
      )}
    </section>
  )
}
