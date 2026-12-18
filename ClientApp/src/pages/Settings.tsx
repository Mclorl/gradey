import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Btn, Check, Dialog, Input, Select, Toggle } from '../components/ui'
import { useUser } from '../lib/AppContext'
import { changePassword, deleteAccount, setUserTimeZone, uid, updateAccount } from '../lib/db'
import { formatGrade, overallAverage, subjectGrade, weightsTotal } from '../lib/game'
import { normalizeLanguage, SUPPORTED_LANGUAGES, useTranslation } from '../lib/i18n'
import type { Settings as S } from '../lib/types'

/** Standard IANA identifiers; Asia/Manila is the product default. */
const TIME_ZONES: string[] = (() => {
  const fallback = [
    'Asia/Manila', 'UTC', 'Asia/Singapore', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Hong_Kong', 'Asia/Bangkok',
    'Asia/Jakarta', 'Asia/Kolkata', 'Asia/Dubai', 'Australia/Sydney', 'Europe/London', 'Europe/Paris',
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Pacific/Honolulu',
  ]
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] }
    const zones = intl.supportedValuesOf?.('timeZone')
    return Array.from(new Set(['Asia/Manila', 'UTC', ...(zones && zones.length ? zones : fallback)])).sort()
  } catch {
    return fallback
  }
})()

type Section = 'account' | 'general' | 'academic' | 'pomodoro' | 'quests' | 'cosmetic'

const GROUPS: { label: string; items: { id: Section; label: string }[] }[] = [
  {
    label: 'Customize',
    items: [
      { id: 'account', label: 'My account' },
      { id: 'general', label: 'General' },
      { id: 'academic', label: 'Academic Preferences' },
    ],
  },
  {
    label: 'Game Settings',
    items: [
      { id: 'pomodoro', label: 'Pomodoro Timer' },
      { id: 'quests', label: 'Daily Quests & EXP' },
      { id: 'cosmetic', label: 'Cosmetic & Visual Effects' },
    ],
  },
]

function mapInitialTab(raw?: string): Section {
  switch (raw?.toLowerCase()) {
    case 'my-account':
    case 'account':
      return 'account'
    case 'academic':
    case 'academic-preferences':
      return 'academic'
    case 'pomodoro':
    case 'pomodoro-timer':
      return 'pomodoro'
    case 'quests':
    case 'daily-quests':
    case 'daily-quests-xp':
      return 'quests'
    case 'cosmetic':
    case 'cosmetics':
    case 'cosmetics-effects':
      return 'cosmetic'
    default:
      return 'general'
  }
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e6d3ad] bg-[#fffdf7]">
      <h3 className="border-b border-[#efe2c6] px-6 py-4 text-[17.5px] font-bold tracking-[-0.015em] text-[#2c293e]">
        {title}
      </h3>
      <div className="flex flex-col gap-5 p-6">{children}</div>
    </section>
  )
}

function Row({ label, desc, children }: { label: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[14.5px] font-semibold text-[#2c293e]">{label}</p>
        {desc && <p className="mt-0.5 text-[13px] leading-relaxed text-[#7c6a50]">{desc}</p>}
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-3">{children}</div>}
    </div>
  )
}

function NumBox({
  value,
  onCommit,
  min = 0,
  max = 100,
  w = 72,
  label,
}: {
  value: number | null
  onCommit: (v: number) => void
  min?: number
  max?: number
  w?: number
  label: string
}) {
  const [t, setT] = useState(value == null ? '' : String(value))
  useEffect(() => setT(value == null ? '' : String(value)), [value])
  const commit = () => {
    if (t.trim() === '') return setT(value == null ? '' : String(value))
    const v = Math.max(min, Math.min(max, Number(t) || 0))
    setT(String(v))
    if (v !== value) onCommit(v)
  }
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={t}
      onChange={(e) => setT(e.target.value.replace(/[^0-9.]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      className="h-9 shrink-0 rounded-xl border border-[#d6c29d] bg-white px-2.5 text-center text-[14px] font-semibold tabular-nums text-[#2c293e] outline-none focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
      style={{ width: w }}
    />
  )
}

const OptCheck = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <label className="flex cursor-pointer items-center gap-2.5">
    <Check on={on} onChange={onChange} label={label} />
    <span className="text-[13.5px] font-medium text-[#5e4d37]">{label}</span>
  </label>
)

export default function Settings() {
  const { data, update, initialSettingsTab, account, refresh } = useUser()
  const { t, setLanguage } = useTranslation()
  const [section, setSection] = useState<Section>(() => mapInitialTab(initialSettingsTab))
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const st = data.settings
  const activeLanguage = normalizeLanguage(st.language)
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const title = GROUPS.flatMap((g) => g.items).find((i) => i.id === section)!.label

  /** Persist to MySQL (or session in preview mode) and sync this tab immediately. */
  const save = async () => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: data.profile.displayName,
          usernameHandle: account.username,
          email: account.email,
          settings: st,
          language: activeLanguage,
          timeZone: st.timeZone,
          streakReminders: st.streakReminders,
          notifyDeadline: st.notifyDeadline,
          notifyExam: st.notifyExam,
          notifyAchievements: st.notifyAchievements,
          notifyLowGrade: st.notifyLowGrade,
          notifyQuests: st.notifyQuests,
          autoCalc: st.autoCalc,
          emailNotifications: false,
        }),
      })
      const json = (await res.json().catch(() => null)) as
        | { success?: boolean; message?: string; language?: string; timeZone?: string }
        | null
      if (!res.ok || !json?.success) throw new Error(json?.message || t('Could not save settings.'))

      const language = normalizeLanguage(json.language ?? activeLanguage)
      const timeZone = json.timeZone ?? st.timeZone
      setLanguage(language)
      setUserTimeZone(timeZone)
      document.cookie = `gradey_lang=${language}; path=/; max-age=31536000; SameSite=Lax`
      try {
        localStorage.setItem('gradey:language', language)
      } catch {
        /* storage may be unavailable */
      }
      update((d) => {
        d.settings.language = language
        d.settings.timeZone = timeZone
        d.settings.emailNotifications = false
      })
      refresh()
      setFeedback({ tone: 'ok', text: t('Settings saved.') })
      // Reload so _Layout.cshtml, Razor views and every React island re-render
      // with the new server-resolved dictionary.
      window.setTimeout(() => window.location.reload(), 600)
    } catch (e) {
      setFeedback({ tone: 'error', text: e instanceof Error ? e.message : t('Could not save settings.') })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 pb-16 pt-7 sm:px-8 sm:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">{t('Settings')}</h1>
          <p className="mt-1 text-[14.5px] text-[#66563c]">{t('Personalize your account, grading preferences, Pomodoro sessions, and visual effects.')}</p>
        </div>
        <div className="flex items-center gap-3">
          {feedback && (
            <p
              role="status"
              className={`max-w-[320px] text-[13px] font-semibold ${feedback.tone === 'ok' ? 'text-[#286947]' : 'text-[#b8432e]'}`}
            >
              {feedback.text}
            </p>
          )}
          <Btn disabled={saving} onClick={save}>
            {saving ? t('Saving…') : t('Save changes')}
          </Btn>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Clean Sidebar Navigation */}
        <nav
          aria-label="Settings sections"
          className="flex flex-col gap-5 rounded-2xl border border-[#e6d3ad] bg-[#fff4d6] p-4 lg:sticky lg:top-[102px]"
        >
          {GROUPS.map((g) => (
            <div key={g.label} className="flex flex-col gap-1">
              <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#84561b]">{t(g.label)}</p>
              <div className="flex flex-wrap gap-1 lg:flex-col">
                {g.items.map((i) => {
                  const active = section === i.id
                  return (
                    <button
                      key={i.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setSection(i.id)}
                      className={`cursor-pointer rounded-xl px-3.5 py-2.5 text-left text-[14.5px] font-semibold transition-all ${
                        active
                          ? 'bg-[#2c293e] text-[#fffbf2] shadow-xs'
                          : 'text-[#524636] hover:bg-[#ffebb8] hover:text-[#2c293e]'
                      }`}
                    >
                      {t(i.label)}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Main Content Area */}
        <main key={section} className="anim-page-in flex min-w-0 flex-col gap-5">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#2c293e]">{t(title)}</h2>

          {section === 'general' && (
            <>
              <Group title="Notifications & Reminders">
                <div>
                  <p className="text-[14.5px] font-semibold text-[#2c293e]">Notify me about…</p>
                  <div className="mt-3 grid max-w-[480px] grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
                    <OptCheck label="Task deadlines" on={st.notifyDeadline} onChange={(v) => set('notifyDeadline', v)} />
                    <OptCheck label="Achievements" on={st.notifyAchievements} onChange={(v) => set('notifyAchievements', v)} />
                    <OptCheck label="Upcoming exams" on={st.notifyExam} onChange={(v) => set('notifyExam', v)} />
                    <OptCheck label="Low-grade alerts" on={st.notifyLowGrade} onChange={(v) => set('notifyLowGrade', v)} />
                    <OptCheck label="Daily quests" on={st.notifyQuests} onChange={(v) => set('notifyQuests', v)} />
                  </div>
                </div>
                <Row label="Desktop notifications" desc="Receive browser alerts when quests finish or grades need attention">
                  <Toggle
                    label="Desktop notifications"
                    on={st.desktopNotifications}
                    onChange={async (v) => {
                      if (v && 'Notification' in window && Notification.permission !== 'granted') {
                        const p = await Notification.requestPermission()
                        if (p !== 'granted') return
                      }
                      set('desktopNotifications', v)
                    }}
                  />
                </Row>
                <Row label={t('Email notifications')} desc={t('Receive email digests when grades drop below your target')}>
                  <span className="rounded-full bg-[#f0e3c6] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#84561b]">
                    {t('Coming Soon')}
                  </span>
                  <Toggle label={t('Email notifications')} on={false} disabled onChange={() => undefined} />
                </Row>
              </Group>

              <Group title="Language & Region">
                <Row label={t('Language')} desc={t('Choose your preferred interface language')}>
                  <Select
                    ariaLabel={t('Language')}
                    className="w-[210px]"
                    value={activeLanguage}
                    onChange={(v) => {
                      set('language', v)
                      setLanguage(normalizeLanguage(v))
                    }}
                    options={SUPPORTED_LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
                  />
                </Row>
                <Row label={t('Time zone')} desc={t('Used for streaks and daily quest resets')}>
                  <Select
                    ariaLabel={t('Time zone')}
                    className="w-[240px]"
                    value={st.timeZone || 'Asia/Manila'}
                    onChange={(v) => {
                      set('timeZone', v)
                      setUserTimeZone(v)
                    }}
                    options={Array.from(new Set([st.timeZone || 'Asia/Manila', ...TIME_ZONES])).map((z) => ({
                      value: z,
                      label: z.replace(/_/g, ' '),
                    }))}
                  />
                </Row>
                <Row label="Date format" desc="How deadlines and logs are displayed">
                  <Select
                    ariaLabel="Date format"
                    className="w-[210px]"
                    value={st.dateFormat}
                    onChange={(v) => set('dateFormat', v as S['dateFormat'])}
                    options={[
                      { value: 'mdy-short', label: 'Dec. 12, 2026' },
                      { value: 'mm/dd/yyyy', label: '12/12/2026' },
                      { value: 'dd/mm/yyyy', label: '12/12/2026 (D/M)' },
                      { value: 'yyyy-mm-dd', label: '2026-12-12' },
                    ]}
                  />
                </Row>
              </Group>

              <Group title="Application Behavior">
                <Row label="Default startup page" desc="Screen that opens when you sign in to Gradey">
                  <Select
                    ariaLabel="Default startup page"
                    className="w-[210px]"
                    value={st.startupPage}
                    onChange={(v) => set('startupPage', v as S['startupPage'])}
                    options={[
                      { value: 'home', label: 'Home' },
                      { value: 'journey', label: 'Gradey Journey' },
                      { value: 'grades', label: 'Grades' },
                      { value: 'profile', label: 'Profile' },
                    ]}
                  />
                </Row>
                <Row label="Completed tasks display" desc="Choose how finished tasks behave in your TO-DO list">
                  <Select
                    ariaLabel="Completed tasks display"
                    className="w-[210px]"
                    value={st.completedDisplay}
                    onChange={(v) => set('completedDisplay', v as S['completedDisplay'])}
                    options={[
                      { value: 'history', label: 'Move to history' },
                      { value: 'strike', label: 'Keep crossed off' },
                    ]}
                  />
                </Row>
                <Row label={t('Auto-calculate subject averages')} desc={t('Update grade averages instantly as scores change')}>
                  <Check label={t('Auto-calculate subject averages')} on={st.autoCalc} onChange={(v) => set('autoCalc', v)} />
                </Row>
                <Row label="Auto-complete Daily Quests" desc="Mark quests done automatically when a Pomodoro finishes">
                  <Check label="Auto-complete Daily Quests" on={st.autoCheckQuests} onChange={(v) => set('autoCheckQuests', v)} />
                </Row>
                <Row label="Enable keyboard shortcuts" desc="Press N to add a task or G to open Grades">
                  <Check label="Enable keyboard shortcuts" on={st.keyboardShortcuts} onChange={(v) => set('keyboardShortcuts', v)} />
                </Row>
                <Row label="Confirmation prompts" desc="Ask before permanently deleting a score, level, or attendance record">
                  <Check label="Confirmation prompts" on={st.confirmPrompts} onChange={(v) => set('confirmPrompts', v)} />
                </Row>
              </Group>
            </>
          )}

          {section === 'academic' && <AcademicPanel />}
          {section === 'account' && <AccountPanel />}

          {section === 'pomodoro' && (
            <Group title="Pomodoro Timer">
              <Row label="Focus length (minutes)" desc="Default duration of each Daily Quest focus session">
                <NumBox label="Focus length" value={st.focusMinutes} min={5} max={90} onCommit={(v) => set('focusMinutes', v)} />
              </Row>
              <Row label="Short break (minutes)" desc="Rest interval between focus blocks">
                <NumBox label="Short break" value={st.shortBreak} min={1} max={30} onCommit={(v) => set('shortBreak', v)} />
              </Row>
              <Row label="Long break (minutes)" desc="Extended break after four focus sessions">
                <NumBox label="Long break" value={st.longBreak} min={5} max={60} onCommit={(v) => set('longBreak', v)} />
              </Row>
              <Row label="Auto-start breaks" desc="Start the break timer immediately when focus ends">
                <Toggle label="Auto-start breaks" on={st.autoStartBreaks} onChange={(v) => set('autoStartBreaks', v)} />
              </Row>
              <Row label="Timer chime" desc="Play a gentle sound when a focus session finishes">
                <Toggle label="Timer chime" on={st.timerSound} onChange={(v) => set('timerSound', v)} />
              </Row>
            </Group>
          )}

          {section === 'quests' && (
            <Group title="Daily Quests & EXP">
              <Row label="Quests per day" desc="Daily Quests pair automatically with your Smart Suggestions">
                <Select
                  ariaLabel="Quests per day"
                  value={String(st.questsPerDay)}
                  onChange={(v) => set('questsPerDay', Number(v))}
                  options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} quest${n > 1 ? 's' : ''}` }))}
                />
              </Row>
              <Row label="EXP per quest" desc="Experience points earned for each completed Daily Quest">
                <Select
                  ariaLabel="EXP per quest"
                  value={String(st.questExp)}
                  onChange={(v) => set('questExp', Number(v))}
                  options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `+${n} EXP` }))}
                />
              </Row>
              <Row label="EXP pop-ups" desc="Celebrate completed levels on the Journey map">
                <Toggle label="EXP pop-ups" on={st.expPopups} onChange={(v) => set('expPopups', v)} />
              </Row>
              <Row label="Streak reminders" desc="Remind you before your daily study streak resets">
                <Toggle label="Streak reminders" on={st.streakReminders} onChange={(v) => set('streakReminders', v)} />
              </Row>
              <p className="rounded-xl bg-[#f7eedb] px-4 py-2.5 text-[12.5px] italic text-[#6d593e]">
                Journey levels award +4 EXP and final castle checks award +7 EXP upon completion. Every 10 EXP levels you up (+2 HP, +1 Mana).
              </p>
            </Group>
          )}

          {section === 'cosmetic' && (
            <Group title="Cosmetic & Visual Effects">
              <Row label="Cloud transitions" desc="Play the cloud curtain when entering or switching Gradey Journeys">
                <Toggle label="Cloud transitions" on={st.cloudTransitions} onChange={(v) => set('cloudTransitions', v)} />
              </Row>
              <Row label="Ambient world motion" desc="Animated birds, clouds, water sparkles, and leaves on the journey map">
                <Toggle label="Ambient world motion" on={st.ambientMotion} onChange={(v) => set('ambientMotion', v)} />
              </Row>
              <Row label="Confetti bursts" desc="Celebrate level completions and EXP gains with confetti">
                <Toggle label="Confetti bursts" on={st.confetti} onChange={(v) => set('confetti', v)} />
              </Row>
            </Group>
          )}
        </main>
      </div>
    </div>
  )
}

const DEFAULT_KEY = '__default__'
const SEMESTER_KEY = '__semester__'

function AcademicPanel() {
  const { data, update, toast } = useUser()
  const { t } = useTranslation()
  const st = data.settings
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const [weightTarget, setWeightTarget] = useState(DEFAULT_KEY)
  const [goalTarget, setGoalTarget] = useState(SEMESTER_KEY)
  const subject = data.subjects.find((s) => s.id === weightTarget)
  const source = subject
    ? subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight }))
    : st.defaultWeights.map((w) => ({ id: uid(), ...w }))
  const [rows, setRows] = useState(source)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setRows(source), [weightTarget])

  const total = weightsTotal(rows)
  const valid = total === 100 && rows.every((r) => r.name.trim())

  const commitWeights = (next: typeof rows) => {
    setRows(next)
    if (weightsTotal(next) !== 100 || next.some((r) => !r.name.trim())) return
    update((d) => {
      if (subject) {
        const s = d.subjects.find((x) => x.id === subject.id)
        if (s) {
          s.categories = next.map((r) => ({
            id: r.id,
            name: r.name.trim(),
            weight: r.weight,
            scores: s.categories.find((c) => c.id === r.id)?.scores ?? [],
          }))
        }
      } else {
        d.settings.defaultWeights = next.map((r) => ({ name: r.name.trim(), weight: r.weight }))
      }
    })
  }

  const [y1, y2] = st.schoolYear.split(/[–-]/).map((x) => x.trim())
  const goalSubject = data.subjects.find((s) => s.id === goalTarget)
  const goal = goalSubject ? goalSubject.goal ?? st.targetGoal : st.targetGoal
  const finalGrade = goalSubject ? subjectGrade(goalSubject) : overallAverage(data.subjects)
  // When automatic calculation is off, grades only refresh on "Calculate".
  const [calcSnapshot, setCalcSnapshot] = useState<number | null>(null)
  const shownGrade = st.autoCalc ? finalGrade : calcSnapshot
  useEffect(() => setCalcSnapshot(null), [goalTarget])
  const subjectOptions = (first: { value: string; label: string }) => [
    first,
    ...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name })),
  ]

  return (
    <>
      <Group title="Grade System">
        <Row label="Grading scale" desc="Choose how averages are formatted across Gradey">
          <Select
            ariaLabel="Grading scale"
            value={st.gradeSystem}
            onChange={(v) => set('gradeSystem', v as S['gradeSystem'])}
            options={[
              { value: 'percent', label: 'Percentage (0–100%)' },
              { value: 'gpa4', label: '4.0 GPA Scale' },
              { value: 'ph', label: 'PH Scale (1.00–5.00)' },
            ]}
          />
        </Row>

        <div className="flex flex-col gap-3 border-t border-[#efe2c6] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[14.5px] font-semibold text-[#2c293e]">Computation weights</p>
              <p className="text-[13px] text-[#7c6a50]">Customize default or per-subject category weights</p>
            </div>
            <Select
              ariaLabel="Subject for computation weight"
              value={weightTarget}
              onChange={setWeightTarget}
              options={subjectOptions({ value: DEFAULT_KEY, label: 'Default (new subjects)' })}
            />
          </div>

          <div className="grid max-w-[540px] gap-2.5 sm:grid-cols-2">
            {rows.map((r, i) => (
              <div key={r.id} className="flex items-center gap-2">
                <input
                  aria-label="Category name"
                  value={r.name}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  onBlur={() => commitWeights(rows)}
                  className="h-9 min-w-0 flex-1 rounded-xl border border-[#e3cfa9] bg-white px-2.5 text-[13.5px] font-medium text-[#2c293e] outline-none focus:border-[#c88d32]"
                />
                <NumBox
                  label={`${r.name} weight`}
                  w={64}
                  value={r.weight}
                  onCommit={(v) => commitWeights(rows.map((x, j) => (j === i ? { ...x, weight: v } : x)))}
                />
                <span className="text-[13px] text-[#8a7960]">%</span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${r.name}`}
                    onClick={() => commitWeights(rows.filter((_, j) => j !== i))}
                    className="cursor-pointer text-base text-[#8a7960] hover:text-[#b8432e]"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Btn
              v="chip"
              className="!py-1.5 !text-[12.5px]"
              onClick={() => setRows([...rows, { id: uid(), name: 'New category', weight: Math.max(0, 100 - total) }])}
            >
              + Add category
            </Btn>
            <p className={`text-[12.5px] font-semibold ${valid ? 'text-[#286947]' : 'text-[#b8432e]'}`}>
              Total: {total}% {valid ? '✓' : '(must equal 100%)'}
            </p>
          </div>
        </div>
      </Group>

      <Group title="Semester & Target Goal">
        <Row label="Current semester & school year">
          <Input
            aria-label="Semester"
            className="!w-[140px] !py-2"
            value={st.semesterLabel}
            onChange={(e) => set('semesterLabel', e.target.value)}
          />
          <div className="flex items-center gap-1.5">
            <Input
              aria-label="School year start"
              className="!w-[78px] !py-2 text-center"
              value={y1 ?? ''}
              onChange={(e) => set('schoolYear', `${e.target.value}–${y2 ?? ''}`)}
            />
            <span className="text-[#8a7960]">–</span>
            <Input
              aria-label="School year end"
              className="!w-[78px] !py-2 text-center"
              value={y2 ?? ''}
              onChange={(e) => set('schoolYear', `${y1 ?? ''}–${e.target.value}`)}
            />
          </div>
        </Row>

        <Row label="Target grade goal" desc="Customize for the whole semester or a specific course">
          <Select
            ariaLabel="Target goal scope"
            value={goalTarget}
            onChange={setGoalTarget}
            options={subjectOptions({ value: SEMESTER_KEY, label: 'Whole semester' })}
          />
          <NumBox
            label="Target goal"
            value={goal}
            min={50}
            max={100}
            onCommit={(v) => {
              update((d) => {
                if (goalSubject) {
                  const s = d.subjects.find((x) => x.id === goalSubject.id)
                  if (s) s.goal = v
                } else {
                  d.settings.targetGoal = v
                }
              })
              toast(`Target goal updated to ${v}%`)
            }}
          />
          <span className="rounded-xl bg-[#f7eedb] px-3 py-1.5 text-[13px] font-semibold tabular-nums text-[#2c293e]">
            Current: {formatGrade(shownGrade, st.gradeSystem)}
          </span>
          {!st.autoCalc && (
            <Btn v="chip" className="!py-1.5 !text-[12.5px]" onClick={() => setCalcSnapshot(finalGrade)}>
              {t('Calculate')}
            </Btn>
          )}
        </Row>
      </Group>

      <Group title="Smart Suggestions">
        <Row label="Required score forecasts" desc="Show the minimum average needed on ungraded items to hit your goal">
          <Toggle label="Required score forecasts" on={st.suggestRequiredScore} onChange={(v) => set('suggestRequiredScore', v)} />
        </Row>
        <Row label="Dashboard study suggestions" desc="Display personalized study prompts on Home">
          <Toggle label="Dashboard study suggestions" on={st.smartSuggestions} onChange={(v) => set('smartSuggestions', v)} />
        </Row>
        <Row label="Priority subject alerts" desc="Highlight courses falling below your target grade">
          <Toggle label="Priority subject alerts" on={st.suggestBelowTarget} onChange={(v) => set('suggestBelowTarget', v)} />
        </Row>
        <Row label="Daily Quest pairing" desc="Match Pomodoro Daily Quests to your lowest-performing courses">
          <Toggle label="Daily Quest pairing" on={st.questPairing} onChange={(v) => set('questPairing', v)} />
        </Row>
      </Group>
    </>
  )
}

function AccountPanel() {
  const { data, account, update, toast, refresh, signOut } = useUser()
  const [name, setName] = useState(data.profile.displayName)
  const [username, setUsername] = useState(account.username)
  const [email, setEmail] = useState(account.email)
  const [pw, setPw] = useState({ cur: '', next: '' })
  const [err, setErr] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <>
      <Group title="Profile">
        <Row label="Display name" desc="Shown on your profile, friends list, and leaderboard">
          <Input aria-label="Display name" className="!w-[250px]" value={name} onChange={(e) => setName(e.target.value)} />
        </Row>
        <Row label="Username" desc="Friends find you by this handle">
          <Input
            aria-label="Username"
            className="!w-[250px]"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
          />
        </Row>
        <Row label="Email address" desc="Used to sign in to Gradey">
          <Input aria-label="Email" type="email" className="!w-[250px]" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Row>
        {err && <p className="text-[13.5px] font-medium text-[#b8432e]">{err}</p>}
        <div className="flex justify-end">
          <Btn
            onClick={() => {
              if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) {
                return setErr('Username must be 3–20 letters, numbers, dots or underscores.')
              }
              const e = updateAccount(account.id, { username, email: email.trim().toLowerCase() })
              if (e) return setErr(e)
              setErr('')
              update((d) => void (d.profile.displayName = name.trim() || username))
              refresh()
              toast('Account details updated')
            }}
          >
            Save account
          </Btn>
        </div>
      </Group>

      <Group title="Security">
        <Row label="Current password">
          <Input
            aria-label="Current password"
            type="password"
            className="!w-[250px]"
            value={pw.cur}
            onChange={(e) => setPw({ ...pw, cur: e.target.value })}
          />
        </Row>
        <Row label="New password" desc="At least 6 characters">
          <Input
            aria-label="New password"
            type="password"
            className="!w-[250px]"
            value={pw.next}
            onChange={(e) => setPw({ ...pw, next: e.target.value })}
          />
        </Row>
        <div className="flex justify-end">
          <Btn
            v="ghost"
            disabled={!pw.cur || !pw.next}
            onClick={async () => {
              const e = await changePassword(account.id, pw.cur, pw.next)
              if (e) return toast(e)
              setPw({ cur: '', next: '' })
              toast('Password updated')
            }}
          >
            Update password
          </Btn>
        </div>
        <div className="border-t border-[#efe2c6] pt-4">
          <Row label="Delete account" desc="Permanently remove your account, grades, journeys, and saved progress">
            <Btn v="danger" onClick={() => setConfirmDelete(true)}>
              Delete account
            </Btn>
          </Row>
        </div>
      </Group>

      {confirmDelete && (
        <Dialog
          eyebrow="MY ACCOUNT"
          title="Delete your account?"
          onClose={() => setConfirmDelete(false)}
          width={450}
          description="This permanently removes your account and every piece of saved progress. This action cannot be undone."
        >
          <div className="flex justify-between">
            <Btn v="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Btn>
            <Btn
              v="danger"
              onClick={() => {
                deleteAccount(account.id)
                signOut()
              }}
            >
              Delete forever
            </Btn>
          </div>
        </Dialog>
      )}
    </>
  )
}
