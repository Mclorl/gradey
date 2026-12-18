import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import ceb from '@locales/ceb.json'
import en from '@locales/en.json'
import tl from '@locales/tl.json'

declare global {
  interface Window {
    __GRADEY_LANG__?: string
    __GRADEY_TRANSLATIONS__?: Record<string, string>
  }
}

export type Language = 'en' | 'tl' | 'ceb'

export const SUPPORTED_LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'tl', label: 'Filipino (Tagalog)' },
  { value: 'ceb', label: 'Bisaya (Cebuano)' },
]

const DICTIONARIES: Record<Language, Record<string, string>> = {
  en: en as Record<string, string>,
  tl: tl as Record<string, string>,
  ceb: ceb as Record<string, string>,
}

const reportedMissing = new Set<string>()

/**
 * The Razor layout injects the server-resolved dictionary before the island
 * mounts. It is only valid for the language it was rendered for.
 */
function serverTranslations(language: Language): Record<string, string> | undefined {
  if (typeof window === 'undefined') return undefined
  if (normalizeLanguage(window.__GRADEY_LANG__) !== language) return undefined
  return window.__GRADEY_TRANSLATIONS__
}

/** Only en / tl / ceb are accepted. Anything else falls back to English. */
export function normalizeLanguage(raw?: string | null): Language {
  const value = (raw ?? '').trim().toLowerCase()
  if (value === 'tl' || value === 'tagalog' || value === 'filipino' || value === 'fil') return 'tl'
  if (value === 'ceb' || value === 'bisaya' || value === 'cebuano') return 'ceb'
  return 'en'
}

export function detectInitialLanguage(): Language {
  if (typeof document === 'undefined') return 'en'
  const injected = typeof window === 'undefined' ? undefined : window.__GRADEY_LANG__
  const fromHtml = document.documentElement.dataset.lang ?? document.documentElement.lang
  const fromCookie = document.cookie
    .split(';')
    .map((part) => part.trim().split('='))
    .find(([key]) => key === 'gradey_lang')?.[1]
  let stored: string | null = null
  try {
    stored = localStorage.getItem('gradey:language')
  } catch {
    /* storage may be unavailable */
  }
  // The server already resolved cookie -> MySQL -> en, so trust it first.
  return normalizeLanguage(injected ?? stored ?? fromCookie ?? fromHtml)
}

function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  )
}

function flagMissing(language: Language, key: string) {
  const id = `${language}:${key}`
  if (reportedMissing.has(id)) return
  reportedMissing.add(id)
  // Makes missing keys visible in development and in browser diagnostics.
  console.warn(`[gradey/i18n] Missing ${language} translation for key: ${key}`)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gradey:i18n-missing', { detail: { language, key } }))
  }
}

export type Translate = (key: string, vars?: Record<string, string | number>) => string

interface TranslationContextValue {
  language: Language
  t: Translate
  setLanguage: (language: Language) => void
}

const TranslationContext = createContext<TranslationContextValue | null>(null)

/**
 * Shared language provider for every React island. The active language is
 * mirrored to <html lang/data-lang>, a readable cookie (for Razor), and
 * localStorage so a reload or a server round-trip keeps the same language.
 */
export function LocaleProvider({ children, language }: { children: ReactNode; language?: string | null }) {
  const [active, setActive] = useState<Language>(() =>
    language ? normalizeLanguage(language) : detectInitialLanguage(),
  )

  useEffect(() => {
    const next = normalizeLanguage(language)
    setActive((current) => (current === next ? current : next))
  }, [language])

  useEffect(() => {
    const root = document.documentElement
    root.lang = active
    root.dataset.lang = active
    try {
      localStorage.setItem('gradey:language', active)
    } catch {
      /* storage may be unavailable */
    }
    document.cookie = `gradey_lang=${active}; path=/; max-age=31536000; SameSite=Lax`
  }, [active])

  const t = useCallback<Translate>(
    (key, vars) => {
      const translated = serverTranslations(active)?.[key] ?? DICTIONARIES[active][key]
      const fallback = serverTranslations('en')?.[key] ?? DICTIONARIES.en[key]
      if (translated === undefined) flagMissing(active, key)
      else if (fallback === undefined) flagMissing('en', key)
      return interpolate(translated ?? fallback ?? key, vars)
    },
    [active],
  )

  const value = useMemo(() => ({ language: active, t, setLanguage: setActive }), [active, t])
  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>
}

export function useTranslation(): TranslationContextValue {
  const ctx = useContext(TranslationContext)
  if (!ctx) throw new Error('useTranslation must be used inside <LocaleProvider>')
  return ctx
}

/** For non-React helpers; keeps the same fallback/flag behaviour. */
export function translate(key: string, language?: string | null, vars?: Record<string, string | number>): string {
  const lang = normalizeLanguage(language)
  const translated = serverTranslations(lang)?.[key] ?? DICTIONARIES[lang][key]
  const fallback = serverTranslations('en')?.[key] ?? DICTIONARIES.en[key]
  if (translated === undefined) flagMissing(lang, key)
  else if (fallback === undefined) flagMissing('en', key)
  return interpolate(translated ?? fallback ?? key, vars)
}
