import { useEffect, useRef, useState } from 'react'
import luluIcon from '../assets/lulu-icon.png'

const quickPrompts = [
  '¿qué hago si me llega un citatorio?',
  'quiero denunciar violencia doméstica',
  'cuánto cuesta un abogado de familia',
]

const demoAnswers = {
  '¿qué hago si me llega un citatorio?':
    'un citatorio es una notificación oficial para que te presentes en una audiencia o proceso. no lo ignores: tienes plazos legales para responder.',
  'quiero denunciar violencia doméstica':
    'puedes denunciar en la felcv más cercana o en el ministerio público. tienes derecho a medidas de protección inmediatas.',
  'cuánto cuesta un abogado de familia':
    'en ama llulla los precios son públicos: desde bs. 250/sesión. puedes filtrar por precio en el explorador.',
}

const citation = 'art. 5 · ley n.º 348 · ley integral para garantizar a las mujeres una vida libre de violencia'

const languages = ['español', 'quechua', 'aymara', 'inglés'];

export default function LuluScreen() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [showSource, setShowSource] = useState(false)
  const [language, setLanguage] = useState('español')
  const chatRef = useRef(null)

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight
    }
  }, [messages, showSource])

  function send(text) {
    const question = text.trim()
    if (!question) return
    // Aquí podrías añadir lógica multilingüe y voz
    const answer =
      demoAnswers[question] ||
      'gracias por tu consulta. en la versión completa, lulu analiza tu caso con ia y cita la norma exacta que lo respalda.'

    setMessages((prev) => [...prev, { role: 'user', text: question }, { role: 'lulu', text: answer }])
    setInput('')
  }

  return (
    <div className="lulu-screen">
      <div className="lulu-controls">
        {languages.map((lang) => (
          <button
            key={lang}
            className={`lulu-lang-btn${lang === language ? ' lulu-lang-active' : ''}`}
            type="button"
            aria-pressed={lang === language}
            onClick={() => setLanguage(lang)}
          >
            {lang}
          </button>
        ))}
        <button
          className="lulu-voice-btn"
          type="button"
          disabled
          title="Proximamente podrás consultar por voz"
        >
          🎤 consulta por voz
        </button>
      </div>
      {messages.length === 0 ? (
        <div className="lulu-landing">
          <img className="lulu-avatar-img" src={luluIcon} alt="lulu" />
          <h2 className="lulu-title">hola, soy lulu</h2>
          <p className="lulu-subtitle">
            tu asistente legal con respaldo normativo. Puedes preguntar en español, quechua, aymara o inglés. Muy pronto: consulta por voz.
          </p>
          <div className="lulu-prompts">
            {quickPrompts.map((p) => (
              <button key={p} className="lulu-prompt" onClick={() => send(p)}>
                {p}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="lulu-chat" ref={chatRef} role="log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`lulu-bubble lulu-bubble-${m.role}`}>
              {m.role === 'lulu' && (
                <img className="lulu-bubble-avatar" src={luluIcon} alt="lulu" />
              )}
              <span>{m.text}</span>
              {m.role === 'lulu' && (
                <button
                  className="lulu-source-btn"
                  onClick={() => setShowSource((s) => !s)}
                  aria-label="ver fuente normativa"
                >
                  📖 ver fuente
                </button>
              )}
            </div>
          ))}
          {showSource && <div className="lulu-source-card">📖 {citation}</div>}
        </div>
      )}

      <form
        className="lulu-input-bar"
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
      >
        <input
          className="lulu-input"
          placeholder="habla tu caso o escribe aquí..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button className="lulu-send" type="submit" aria-label="enviar">
          ➤
        </button>
      </form>
    </div>
  )
}