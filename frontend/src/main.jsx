import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { I18nProvider } from './i18n.jsx'
import './index.css'

// Primera visita: todavía no hay idioma guardado → pantalla de bienvenida.
// Se lee antes de montar I18nProvider, que guarda 'es' por defecto.
let firstVisit = false
try {
  firstVisit = window.localStorage.getItem('ama-llulla-language') === null
} catch {
  firstVisit = false
}

// Service worker (PWA) solo en producción.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider>
      <App firstVisit={firstVisit} />
    </I18nProvider>
  </React.StrictMode>,
)
