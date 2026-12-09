import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { dictionaries, hasKey, intlLocales, translate } from './locales/index.js'

// Textos de interfaz en 4 idiomas: están en src/locales (es.js es la referencia).
// IMPORTANTE: las traducciones al quechua y aymara son PRELIMINARES y deben
// revisarse con hablantes nativos antes de un lanzamiento real (npm run i18n:export).
// Si falta una clave en un idioma, se usa el español.

// speech: idioma del dictado y de la lectura en voz alta. El navegador no reconoce
// quechua ni aymara, así que en esos idiomas se usa el castellano de Bolivia.
export const languageOptions = [
  { key: 'es', speech: 'es-BO' },
  { key: 'qu', speech: 'es-BO' },
  { key: 'ay', speech: 'es-BO' },
  { key: 'en', speech: 'en-US' },
]

const storageKey = 'ama-llulla-language'
const I18nContext = createContext(null)

function readStoredLanguage() {
  try {
    const value = window.localStorage.getItem(storageKey)
    return dictionaries[value] ? value : 'es'
  } catch {
    return 'es'
  }
}

export function I18nProvider({ children }) {
  const [language, setLanguage] = useState(readStoredLanguage)

  const t = useCallback((key, params) => translate(language, key, params), [language])

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, language)
    } catch {
      // almacenamiento no disponible: el idioma solo dura esta sesión
    }
    document.documentElement.lang = language
    document.title = translate(language, 'app.title')
  }, [language])

  const value = useMemo(() => ({
    language,
    setLanguage,
    t,
    // Traduce un valor guardado que puede ser una clave o (en datos viejos) un texto.
    tv: (value, params) => (hasKey(value) ? translate(language, value, params) : value),
    locale: intlLocales[language] ?? 'es-BO',
    speechLang: languageOptions.find((l) => l.key === language)?.speech ?? 'es-BO',
  }), [language, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

export function LanguageSwitcher({ compact = false }) {
  const { language, setLanguage, t } = useI18n()
  return (
    <div className={`lang-switcher${compact ? ' lang-switcher-compact' : ''}`} role="group" aria-label={t('lang.switcher')}>
      {languageOptions.map((option) => (
        <button
          key={option.key}
          type="button"
          className={`lang-btn${language === option.key ? ' lang-btn-active' : ''}`}
          aria-pressed={language === option.key}
          onClick={() => setLanguage(option.key)}
        >
          {t(`lang.option.${option.key}`)}
        </button>
      ))}
    </div>
  )
}
