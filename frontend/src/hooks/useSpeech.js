import { useCallback, useEffect, useRef, useState } from 'react'

function getRecognitionClass() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

/**
 * Dictado por voz con la Web Speech API.
 * @param {{ lang: string, onResult: (text: string) => void }} options
 */
export function useSpeech({ lang, onResult }) {
  const Recognition = getRecognitionClass()
  const supported = Boolean(Recognition)
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult

  useEffect(() => () => recognitionRef.current?.abort(), [])

  const start = useCallback(() => {
    if (!Recognition || recognitionRef.current) return
    const recognition = new Recognition()
    recognition.lang = lang
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim()
      if (transcript) onResultRef.current?.(transcript)
    }
    recognition.onend = () => {
      recognitionRef.current = null
      setListening(false)
    }
    recognition.onerror = () => {
      recognitionRef.current = null
      setListening(false)
    }
    recognitionRef.current = recognition
    setListening(true)
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setListening(false)
    }
  }, [Recognition, lang])

  const stop = useCallback(() => {
    recognitionRef.current?.stop()
  }, [])

  return { supported, listening, start, stop }
}

const synthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

/**
 * Lee un texto en voz alta. lang: 'es-BO' (también para quechua y aymara, que el navegador
 * no tiene) o 'en-US'. Si no hay voz exacta, usa cualquiera del mismo idioma.
 */
export function speak(text, lang = 'es-BO') {
  if (!synthesisSupported) return false
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voices = synth.getVoices()
  const base = lang.slice(0, 2).toLowerCase()
  const voice =
    voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(base))
  utterance.lang = voice?.lang || lang
  if (voice) utterance.voice = voice
  synth.speak(utterance)
  return true
}

export function stopSpeaking() {
  if (synthesisSupported) window.speechSynthesis.cancel()
}

export const canSpeak = synthesisSupported
