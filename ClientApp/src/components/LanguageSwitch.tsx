import { useApp } from '../lib/AppContext'
import { LANGUAGES, tr } from '../lib/i18n'

/** For the pages before login. Students change it in Settings once they are signed in. */
export default function LanguageSwitch() {
  const { language, setGuestLanguage } = useApp()
  return (
    <div role="group" aria-label={tr('Language')} className="btn-group btn-group-sm">
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          aria-pressed={language === l.value}
          onClick={() => setGuestLanguage(l.value)}
          className={`btn ${language === l.value ? 'btn-dark' : 'btn-light'}`}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
