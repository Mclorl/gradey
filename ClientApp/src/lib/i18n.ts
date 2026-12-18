import TAGALOG from '../locales/tl.json'

export type Language = 'en' | 'tl'

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'tl', label: 'Tagalog' },
]

/** A text the app shows, written in English. Every one needs a translation in locales/tl.json. */
export type Text = keyof typeof TAGALOG

const STORAGE = 'gradey:language'

const isLanguage = (x: string | null): x is Language => LANGUAGES.some((l) => l.value === x)

/** The language last used in this browser, for the pages before login. */
export function savedLanguage(): Language {
  const saved = localStorage.getItem(STORAGE)
  return isLanguage(saved) ? saved : 'en'
}

let language: Language | null = null

export function setLanguage(next: Language) {
  if (next === language) return
  language = next
  document.documentElement.lang = next
  localStorage.setItem(STORAGE, next)
}

/** For month names. Browsers know Tagalog as Filipino. */
export const locale = () => (language === 'tl' ? 'fil-PH' : 'en-US')

type Values = Record<string, string | number>

/** Translates a text, then fills in its {placeholders}. */
export function tr(text: Text, values: Values = {}) {
  const translated = language === 'tl' ? TAGALOG[text] : text
  return translated.replace(/\{(\w+)\}/g, (whole, key: string) => String(values[key] ?? whole))
}

/** Picks the singular or plural text for `n`, which fills in {n}. */
export const trn = (n: number, one: Text, many: Text, values?: Values) => tr(n === 1 ? one : many, { n, ...values })

/** Translates a text that comes from the server. Without a translation it stays in English. */
export const trServer = (text: string) => (text in TAGALOG ? tr(text as Text) : text)
