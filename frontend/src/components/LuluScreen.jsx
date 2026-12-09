import { useEffect, useRef, useState } from 'react'
import luluIcon from '../assets/lulu-icon.png'
import { LanguageSwitcher, useI18n } from '../i18n.jsx'
import { answerWithOptionalAI } from '../lulu/engine.js'
import { canSpeak, speak, stopSpeaking, useSpeech } from '../hooks/useSpeech.js'

const TYPING_MS = 600

// Atajos que llevan a temas reales de la base normativa (claves lulu.prompt.N en src/locales;
// en cada idioma usan palabras clave de ese idioma).
const quickPrompts = ['lulu.prompt.1', 'lulu.prompt.2', 'lulu.prompt.3', 'lulu.prompt.4', 'lulu.prompt.5']

// En quechua y aymara se muestra el botón "ver en español" y la nota de voz en castellano.
const NATIVE_REVIEW_LANGUAGES = new Set(['qu', 'ay'])

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function textToRead(content) {
  return [content.text, ...(content.pasos || [])].join('. ')
}

export default function LuluScreen({ onSeeLawyers, onQuestionAsked }) {
  const { t, language, speechLang } = useI18n()
  // El chat vive solo en este estado: no se guarda en ningún lado
  // y se borra al cambiar de pestaña (el componente se desmonta).
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [openCitations, setOpenCitations] = useState(() => new Set())
  // Respuestas que el usuario pidió ver en español (ids de mensajes).
  const [showOriginal, setShowOriginal] = useState(() => new Set())
  const chatRef = useRef(null)
  const nextIdRef = useRef(1)
  const conversationRef = useRef(0)

  const speech = useSpeech({ lang: speechLang, onResult: (text) => send(text) })

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [messages, typing, openCitations])

  useEffect(() => {
    const conversation = conversationRef
    return () => {
      conversation.current += 1 // descarta respuestas pendientes
      stopSpeaking()
    }
  }, [])

  async function send(text) {
    const question = text.trim()
    if (!question || typing) return

    const conversation = conversationRef.current
    setMessages((prev) => [...prev, { id: nextIdRef.current++, role: 'user', text: question }])
    setInput('')
    setTyping(true)
    onQuestionAsked?.()

    const [reply] = await Promise.all([answerWithOptionalAI(question, language), wait(TYPING_MS)])
    if (conversation !== conversationRef.current) return

    setMessages((prev) => [...prev, { id: nextIdRef.current++, role: 'lulu', language, ...reply }])
    setTyping(false)
  }

  function clearConversation() {
    conversationRef.current += 1
    stopSpeaking()
    speech.stop()
    setMessages([])
    setOpenCitations(new Set())
    setShowOriginal(new Set())
    setTyping(false)
    setInput('')
  }

  function toggleOriginal(id) {
    setShowOriginal((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleCitation(key) {
    setOpenCitations((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const voiceTitle = speech.supported
    ? speech.listening ? t('lulu.listening') : t('lulu.voiceTitle')
    : t('lulu.voiceUnsupported')

  return (
    <div className="lulu-screen">
      <div className="lulu-controls">
        <LanguageSwitcher compact />
      </div>

      <div className="lulu-privacy" role="note">
        <span>🔒 {t('lulu.privacy')}</span>
        {messages.length > 0 && (
          <button className="lulu-clear-btn" type="button" onClick={clearConversation}>
            🗑 {t('lulu.clear')}
          </button>
        )}
      </div>

      {NATIVE_REVIEW_LANGUAGES.has(language) && (
        <p className="lulu-lang-note">{t('lulu.voiceNote')}</p>
      )}

      {messages.length === 0 ? (
        <div className="lulu-landing">
          <img className="lulu-avatar-img" src={luluIcon} alt={t('lulu.avatarAlt')} />
          <h2 className="lulu-title">{t('lulu.hello')}</h2>
          <p className="lulu-subtitle">{t('lulu.intro')}</p>
          <div className="lulu-prompts">
            {quickPrompts.map((key) => (
              <button key={key} type="button" className="lulu-prompt" onClick={() => send(t(key))}>
                {t(key)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="lulu-chat" ref={chatRef} role="log" aria-live="polite">
          {messages.map((m) => {
            if (m.role === 'user') {
              return (
                <div key={m.id} className="lulu-bubble lulu-bubble-user">
                  <span>{m.text}</span>
                </div>
              )
            }
            // Texto visible: la traducción, o el original en español si el usuario lo pidió.
            const canShowOriginal = NATIVE_REVIEW_LANGUAGES.has(m.language) && Boolean(m.original)
            const original = canShowOriginal && showOriginal.has(m.id)
            const content = original ? m.original : m
            return (
              <div key={m.id} className="lulu-bubble lulu-bubble-lulu">
                <div className="lulu-bubble-head">
                  <img className="lulu-bubble-avatar" src={luluIcon} alt="" />
                  {canSpeak && (
                    <button
                      type="button"
                      className="lulu-icon-btn"
                      onClick={() => speak(textToRead(content), original ? 'es-BO' : speechLang)}
                      aria-label={t('lulu.readAloud')}
                      title={t('lulu.readAloudTitle')}
                    >
                      🔊
                    </button>
                  )}
                  {canShowOriginal && (
                    <button
                      type="button"
                      className="lulu-original-btn"
                      onClick={() => toggleOriginal(m.id)}
                      aria-pressed={original}
                    >
                      {original ? t('lulu.viewTranslation') : t('lulu.viewSpanish')}
                    </button>
                  )}
                </div>

                <p className="lulu-answer-text" lang={original ? 'es' : m.language}>{content.text}</p>

                {content.pasos?.length > 0 && (
                  <ol className="lulu-steps" lang={original ? 'es' : m.language}>
                    {content.pasos.map((paso) => <li key={paso}>{paso}</li>)}
                  </ol>
                )}

                {content.citas?.length > 0 && (
                  <div className="lulu-citations">
                    {content.citas.map((cita, i) => {
                      const key = `${m.id}-${i}`
                      const open = openCitations.has(key)
                      return (
                        <div key={key} className="lulu-citation">
                          <button
                            type="button"
                            className={`lulu-source-btn${open ? ' lulu-source-btn-open' : ''}`}
                            onClick={() => toggleCitation(key)}
                            aria-expanded={open}
                          >
                            📖 {cita.articulo}
                          </button>
                          {open && (
                            <div className="lulu-source-card">
                              <strong>{cita.norma}</strong>
                              <span className="lulu-source-article">{cita.articulo}</span>
                              <p>{cita.resumen}</p>
                              <a href={cita.url} target="_blank" rel="noopener noreferrer">
                                {t('lulu.fullNorm')}
                              </a>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                {m.area && onSeeLawyers && (
                  <button
                    type="button"
                    className="lulu-lawyers-btn"
                    onClick={() => onSeeLawyers(m.area)}
                  >
                    {t('lulu.seeLawyers', { area: t(`specialty.${m.area}`) })}
                  </button>
                )}
              </div>
            )
          })}

          {typing && (
            <div className="lulu-bubble lulu-bubble-lulu lulu-typing" aria-label={t('lulu.typing')}>
              <img className="lulu-bubble-avatar" src={luluIcon} alt="" />
              {t('lulu.typing')}
              <span className="lulu-dots"><span>.</span><span>.</span><span>.</span></span>
            </div>
          )}
        </div>
      )}

      <form
        className="lulu-input-bar"
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        {/* el span muestra el tooltip aunque el botón esté desactivado */}
        <span className="lulu-mic-wrap" title={voiceTitle}>
          <button
            className={`lulu-mic${speech.listening ? ' lulu-mic-on' : ''}`}
            type="button"
            disabled={!speech.supported || typing}
            aria-label={voiceTitle}
            onClick={speech.listening ? speech.stop : speech.start}
          >
            🎤
          </button>
        </span>
        <input
          className="lulu-input"
          placeholder={speech.listening ? t('lulu.listening') : t('lulu.placeholder')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="lulu-send" type="submit" aria-label={t('common.send')} disabled={typing}>
          ➤
        </button>
      </form>
    </div>
  )
}
