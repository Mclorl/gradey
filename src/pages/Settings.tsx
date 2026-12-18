import { useEffect, useState, type ReactNode } from 'react'
import { Btn, Check, Dialog } from '../components/ui'
import { useUser } from '../lib/AppContext'
import { changePassword, deleteAccount, uid, updateAccount } from '../lib/db'
import { formatGrade, subjectGrade, weightsTotal } from '../lib/game'
import { normalizeLanguage, SUPPORTED_LANGUAGES, useTranslation } from '../lib/i18n'
import type { Settings as S } from '../lib/types'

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

/* ---------- Design primitives (Settings page frame) ---------- */

const Line = ({ w = 'w-full' }: { w?: string }) => <div className={`h-px shrink-0 bg-[#ccba9d] ${w}`} />

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <Line />
      <h3 className="font-inter-semibold px-4 py-[19px] text-[22.32px] leading-[28.8px] tracking-[-0.504px] text-[#2c293e] sm:pl-[43px]">{title}</h3>
      <Line />
      <div className="flex flex-col gap-[20px] px-4 pb-[34px] pt-[22px] sm:pl-[43px] sm:pr-[33px]">{children}</div>
    </section>
  )
}

function Row({ label, desc, children }: { label: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">{label}</p>
        {desc && <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">{desc}</p>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-[13px]">{children}</div>}
    </div>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="relative h-[32px] w-[64px] shrink-0 cursor-pointer transition-transform active:scale-95">
      <img alt="" className="absolute inset-0 block size-full max-w-none" src={on ? '/assets/4ac0b99a6e6f0a50.svg' : '/assets/60bd1a79e02130e4.svg'} />
    </button>
  )
}

function Select({ value, onChange, options, w = 112, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; w?: number; label: string }) {
  return (
    <span className="relative inline-block h-[34px] shrink-0" style={{ width: w }}>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="font-inter-regular size-full cursor-pointer appearance-none truncate rounded-[10px] border border-[#756046] bg-[#fdfdfd] pl-[12px] pr-[34px] text-[14px] text-[#2c293e] outline-none focus:shadow-[0_0_0_3px_#ffb54555]">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <img alt="" className="pointer-events-none absolute right-[10px] top-[12px] h-[10.06px] w-[18px]" src="/assets/a4ab66fe954c1b98.svg" />
    </span>
  )
}

/** Numeric field that commits a clamped value on blur / Enter. */
function NumBox({ value, onCommit, min = 0, max = 100, w = 67, label, disabled }: { value: number | null; onCommit: (v: number) => void; min?: number; max?: number; w?: number; label: string; disabled?: boolean }) {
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
      disabled={disabled}
      value={t}
      onChange={(e) => setT(e.target.value.replace(/[^0-9.]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      className="font-inter-regular h-[34px] shrink-0 rounded-[10px] border border-[#756046] bg-[#fdfdfd] px-[10px] text-center text-[14px] text-[#2c293e] outline-none focus:shadow-[0_0_0_3px_#ffb54555] disabled:bg-[#f6edda]"
      style={{ width: w }}
    />
  )
}

function TextBox({ value, onChange, w = 247, label, type = 'text', placeholder }: { value: string; onChange: (v: string) => void; w?: number | string; label: string; type?: string; placeholder?: string }) {
  return (
    <input
      aria-label={label}
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="font-inter-regular h-[34px] max-w-full rounded-[10px] border border-[#756046] bg-[#fdfdfd] px-[12px] text-[14px] text-[#2c293e] outline-none placeholder:text-[#b8a98f] focus:shadow-[0_0_0_3px_#ffb54555]"
      style={{ width: w }}
    />
  )
}

const OptCheck = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <label className="flex cursor-pointer items-center gap-[8px]">
    <Check on={on} onChange={onChange} label={label} />
    <span className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">{label}</span>
  </label>
)

/* ---------- Page ---------- */

export default function Settings() {
  const { data, update } = useUser()
  const { setLanguage } = useTranslation()
  const [section, setSection] = useState<Section>('general')
  const st = data.settings
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const title = GROUPS.flatMap((g) => g.items).find((i) => i.id === section)!.label

  return (
    <div className="flex min-h-[calc(100dvh-96px)] flex-col">
      <div className="border-b border-[#756046] bg-[#ffe9c0] px-4 pb-[13px] pt-[8px] sm:px-[43px]">
        <h1 className="font-inter-bold text-[31px] leading-[40px] tracking-[-0.7px] text-[#2c293e]">Settings</h1>
      </div>
      <div className="flex flex-1 flex-col lg:flex-row">
        <nav aria-label="Settings sections" className="shrink-0 border-[#000] bg-[#ffe9c0] px-[23px] pb-6 pt-[35px] lg:w-[382px] lg:border-r">
          {GROUPS.map((g, gi) => (
            <div key={g.label} className={gi ? 'mt-[35px]' : ''}>
              <p className="font-inter-regular text-[11px] leading-[16.5px] text-[#756046]">{g.label}</p>
              <div className="mt-[5px] h-px w-full max-w-[337px] bg-[#9c855f]" />
              <div className="mt-[7px] flex flex-wrap gap-x-4 lg:flex-col">
                {g.items.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    aria-current={section === i.id ? 'page' : undefined}
                    onClick={() => setSection(i.id)}
                    className={`h-[44px] w-full max-w-[337px] cursor-pointer rounded-[10px] pl-[23px] text-left text-[20px] tracking-[-0.5122px] transition-colors hover:text-[#2c293e] sm:text-[22.683px] max-lg:w-auto max-lg:pl-0 ${section === i.id ? 'font-inter-semibold text-[#2c293e]' : 'font-inter-medium text-[#544f72]'}`}
                  >
                    {i.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <main key={section} className="anim-page-in flex-1 bg-[#fff9ed] pt-[16px] lg:pr-[34px]">
          <h2 className="font-inter-bold px-4 pb-[6px] text-[25.436px] leading-[32.821px] tracking-[-0.5744px] text-[#2c293e] sm:px-[43px]">{title}</h2>
          <div className="lg:pl-[32px]">
            {section === 'general' && (
              <>
                <Group title="Notifications & Reminders">
                  <div>
                    <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Notify me about...</p>
                    <div className="mt-[14px] grid max-w-[480px] grid-cols-1 gap-x-[30px] gap-y-[7px] sm:grid-cols-2 sm:pl-[15px]">
                      <OptCheck label="Task deadline" on={st.notifyDeadline} onChange={(v) => set('notifyDeadline', v)} />
                      <OptCheck label="Achievements" on={st.notifyAchievements} onChange={(v) => set('notifyAchievements', v)} />
                      <OptCheck label="Upcoming examination" on={st.notifyExam} onChange={(v) => set('notifyExam', v)} />
                      <OptCheck label="Low-grade alerts" on={st.notifyLowGrade} onChange={(v) => set('notifyLowGrade', v)} />
                      <OptCheck label="Daily quests" on={st.notifyQuests} onChange={(v) => set('notifyQuests', v)} />
                    </div>
                  </div>
                  <Row label="Desktop Notification" desc="Receive Desktop notification whenever your  grades requires your attention">
                    <Toggle
                      label="Desktop Notification"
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
                  <Row label="Email Notification" desc="Receive Email notification whenever your  grades requires your attention">
                    <span className="rounded-full bg-[#f0e3c6] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#84561b]">Coming Soon</span>
                    <Toggle label="Email Notification" on={false} onChange={() => undefined} />
                  </Row>
                </Group>

                <Group title="Language & Region">
                  <Row label="Language" desc="Choose your preferred language format">
                    <Select
                      label="Language"
                      w={247}
                      value={normalizeLanguage(st.language)}
                      onChange={(v) => {
                        set('language', v)
                        setLanguage(normalizeLanguage(v))
                      }}
                      options={SUPPORTED_LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
                    />
                  </Row>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Time & Date</p>
                      <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Choose your preferred Time & Date format</p>
                    </div>
                    <div className="flex gap-[23px]">
                      <label className="flex flex-col gap-[3px]">
                        <span className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Time zone</span>
                        <Select
                          label="Time zone"
                          value={st.timeZone}
                          onChange={(v) => set('timeZone', v)}
                          options={Array.from(new Set([st.timeZone || 'Asia/Manila', 'UTC', 'Asia/Manila', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'America/New_York', 'America/Los_Angeles'])).map((z) => ({ value: z, label: z.replace(/_/g, ' ') }))}
                        />
                      </label>
                      <label className="flex flex-col gap-[3px]">
                        <span className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Date</span>
                        <Select
                          label="Date format"
                          value={st.dateFormat}
                          onChange={(v) => set('dateFormat', v as S['dateFormat'])}
                          options={[
                            { value: 'mdy-short', label: 'Dec. 12, 2026' },
                            { value: 'mm/dd/yyyy', label: '12/12/2026' },
                            { value: 'dd/mm/yyyy', label: '12/12/2026 (D/M)' },
                            { value: 'yyyy-mm-dd', label: '2026-12-12' },
                          ]}
                        />
                      </label>
                    </div>
                  </div>
                </Group>

                <Group title="Application Behavior">
                  <Row label="Default Startup Page" desc="Choose which screen opens when you log in to Gradey">
                    <Select
                      label="Default Startup Page"
                      w={247}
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
                  <Row label="Completed Tasks Display" desc="Choose how finished tasks behave in your planner">
                    <Select
                      label="Completed Tasks Display"
                      w={247}
                      value={st.completedDisplay}
                      onChange={(v) => set('completedDisplay', v as S['completedDisplay'])}
                      options={[
                        { value: 'history', label: 'Move to completion history' },
                        { value: 'strike', label: 'Keep in list, crossed off' },
                      ]}
                    />
                  </Row>
                  <Row label="Auto-calculate subject averages" desc="Update grade averages instantly as soon as scores are inputted">
                    <Check label="Auto-calculate subject averages" on={st.autoCalc} onChange={(v) => set('autoCalc', v)} />
                  </Row>
                  <Row label="Check off Daily Quests automatically" desc="Mark Daily quests as done immediately upon completing a study timer session">
                    <Check label="Check off Daily Quests automatically" on={st.autoCheckQuests} onChange={(v) => set('autoCheckQuests', v)} />
                  </Row>
                  <Row label="Persistent study timer" desc="Keep the Pomodoro timer running continuously when switching tabs or pages">
                    <Check label="Persistent study timer" on={st.persistentTimer} onChange={(v) => set('persistentTimer', v)} />
                  </Row>
                  <Row label="Enable keyboard shortcuts" desc="Use hotkeys like ‘N’ for a new task and ‘G’ to record a grade">
                    <Check label="Enable keyboard shortcuts" on={st.keyboardShortcuts} onChange={(v) => set('keyboardShortcuts', v)} />
                  </Row>
                  <Row label="Confirmation Prompts" desc="Show confirmation pop-ups when deleting a recorded grade or activity">
                    <Check label="Confirmation Prompts" on={st.confirmPrompts} onChange={(v) => set('confirmPrompts', v)} />
                  </Row>
                </Group>
              </>
            )}

            {section === 'academic' && <AcademicPanel />}
            {section === 'account' && <AccountPanel />}

            {section === 'pomodoro' && (
              <Group title="Pomodoro Timer">
                <Row label="Focus length" desc="Length of each Daily Quest study session (minutes)">
                  <NumBox label="Focus length" value={st.focusMinutes} min={5} max={90} onCommit={(v) => set('focusMinutes', v)} />
                </Row>
                <Row label="Short break" desc="Minutes between focus sessions">
                  <NumBox label="Short break" value={st.shortBreak} min={1} max={30} onCommit={(v) => set('shortBreak', v)} />
                </Row>
                <Row label="Long break" desc="Minutes after every fourth session">
                  <NumBox label="Long break" value={st.longBreak} min={5} max={60} onCommit={(v) => set('longBreak', v)} />
                </Row>
                <Row label="Auto-start breaks" desc="Begin the break timer as soon as a session ends">
                  <Check label="Auto-start breaks" on={st.autoStartBreaks} onChange={(v) => set('autoStartBreaks', v)} />
                </Row>
                <Row label="Timer sound" desc="Play a chime when a session ends">
                  <Toggle label="Timer sound" on={st.timerSound} onChange={(v) => set('timerSound', v)} />
                </Row>
              </Group>
            )}

            {section === 'quests' && (
              <Group title="Daily Quests & EXP">
                <Row label="Quests per day" desc="Daily Quests are paired with your Smart Suggestions">
                  <Select label="Quests per day" value={String(st.questsPerDay)} onChange={(v) => set('questsPerDay', Number(v))} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} quests` }))} />
                </Row>
                <Row label="EXP per quest" desc="EXP earned for each completed Daily Quest">
                  <Select label="EXP per quest" value={String(st.questExp)} onChange={(v) => set('questExp', Number(v))} options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `+${n} EXP` }))} />
                </Row>
                <Row label="EXP pop-ups" desc="Celebrate EXP gains on the Gradey Journey map">
                  <Toggle label="EXP pop-ups" on={st.expPopups} onChange={(v) => set('expPopups', v)} />
                </Row>
                <Row label="Streak reminders" desc="Remind me before my study streak resets">
                  <Toggle label="Streak reminders" on={st.streakReminders} onChange={(v) => set('streakReminders', v)} />
                </Row>
                <p className="font-inter-italic text-[14.143px] leading-[21.214px] text-[#9c855f]">NOTE: Journey levels award +4 EXP and final stages +7 EXP. Every 10 EXP is a level-up (+2 HP, +1 Mana).</p>
              </Group>
            )}

            {section === 'cosmetic' && (
              <Group title="Cosmetic & Visual Effects">
                <Row label="Cloud transitions" desc="Play the cloud curtain when entering or switching journeys">
                  <Toggle label="Cloud transitions" on={st.cloudTransitions} onChange={(v) => set('cloudTransitions', v)} />
                </Row>
                <Row label="Ambient world motion" desc="Birds, clouds, fish and leaves on the journey map">
                  <Toggle label="Ambient world motion" on={st.ambientMotion} onChange={(v) => set('ambientMotion', v)} />
                </Row>
                <Row label="Confetti" desc="Burst of confetti when claiming EXP">
                  <Toggle label="Confetti" on={st.confetti} onChange={(v) => set('confetti', v)} />
                </Row>
              </Group>
            )}
          </div>
        </main>
      </div>
      <div className="h-[84px] border-t border-[#9c855f] bg-[#ffe9c0] lg:ml-[382px]" />
    </div>
  )
}

/* ---------- Academic Preferences (frame 383:482) ---------- */

const DEFAULT_KEY = '__default__'
const SEMESTER_KEY = '__semester__'

function AcademicPanel() {
  const { data, update, toast } = useUser()
  const st = data.settings
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const [weightTarget, setWeightTarget] = useState(DEFAULT_KEY)
  const [goalTarget, setGoalTarget] = useState(SEMESTER_KEY)
  const subject = data.subjects.find((s) => s.id === weightTarget)
  const source = subject ? subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight })) : st.defaultWeights.map((w) => ({ id: uid(), ...w }))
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
        if (s) s.categories = next.map((r) => ({ id: r.id, name: r.name.trim(), weight: r.weight, scores: s.categories.find((c) => c.id === r.id)?.scores ?? [] }))
      } else d.settings.defaultWeights = next.map((r) => ({ name: r.name.trim(), weight: r.weight }))
    })
  }

  const [y1, y2] = st.schoolYear.split(/[–-]/).map((x) => x.trim())
  const goalSubject = data.subjects.find((s) => s.id === goalTarget)
  const goal = goalSubject ? (goalSubject.goal ?? st.targetGoal) : st.targetGoal
  const finalGrade = goalSubject
    ? subjectGrade(goalSubject)
    : (() => {
        const g = data.subjects.map((s) => ({ g: subjectGrade(s), u: s.units || 1 })).filter((x) => x.g != null)
        const u = g.reduce((a, x) => a + x.u, 0)
        return u ? g.reduce((a, x) => a + x.g! * x.u, 0) / u : null
      })()

  const subjectOptions = (first: { value: string; label: string }) => [first, ...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name }))]

  return (
    <>
      <Group title="Grade System">
        <Row label="Grading Scale" desc="Choose your preferred Grading Scale format">
          <OptCheck label="Grade Point System" on={st.gradeSystem === 'gpa4'} onChange={(v) => v && set('gradeSystem', 'gpa4')} />
          <OptCheck label="Percentage System" on={st.gradeSystem === 'percent'} onChange={(v) => v && set('gradeSystem', 'percent')} />
        </Row>
        <div className="flex flex-col gap-[18px]">
          <div>
            <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Computation Weight</p>
            <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Customize your Grading Computation Weight per category</p>
          </div>
          <div className="flex flex-col gap-[20px] sm:pl-[23px]">
            <label className="flex items-center gap-[24px]">
              <span className="font-inter-semibold w-[60px] text-[16.084px] leading-[24.125px] text-[#2c293e]">Subject</span>
              <Select label="Subject for computation weight" w={247} value={weightTarget} onChange={setWeightTarget} options={subjectOptions({ value: DEFAULT_KEY, label: 'Default (new subjects)' })} />
            </label>
            <div className="grid max-w-[460px] grid-cols-1 gap-x-[56px] gap-y-[12px] sm:grid-cols-2">
              {rows.map((r, i) => (
                <div key={r.id} className="flex items-center gap-[12px]">
                  {st.defaultWeights.some((w) => w.name === r.name) || subject?.categories.some((c) => c.id === r.id && c.name === r.name) ? (
                    <span className="font-inter-regular w-[86px] truncate text-[14.143px] leading-[21.214px] text-[#2c293e]" title={r.name}>
                      {r.name}
                    </span>
                  ) : (
                    <input aria-label="Category name" value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} onBlur={() => commitWeights(rows)} className="font-inter-regular h-[26px] w-[86px] rounded-[6px] border border-dashed border-[#b8a98f] bg-transparent px-1.5 text-[14px] text-[#2c293e] outline-none focus:border-[#756046]" />
                  )}
                  <NumBox label={`${r.name} weight`} value={r.weight} onCommit={(v) => commitWeights(rows.map((x, j) => (j === i ? { ...x, weight: v } : x)))} />
                  <span className="font-inter-regular text-[14.143px] text-[#9c855f]">%</span>
                  {rows.length > 1 && (
                    <button type="button" aria-label={`Remove ${r.name}`} onClick={() => commitWeights(rows.filter((_, j) => j !== i))} className="cursor-pointer text-[16px] leading-none text-[#b8a98f] hover:text-[#a8452f]">
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => setRows([...rows, { id: uid(), name: 'New category', weight: Math.max(0, 100 - total) }])} className="font-inter-regular flex h-[34px] w-[167px] cursor-pointer items-center justify-between rounded-[10px] border border-[#756046] bg-[#f6edda] px-[21px] text-[14.143px] text-[#9c855f] transition-colors hover:bg-[#f1e2c0]">
                Add Category <span>+</span>
              </button>
            </div>
            <p className={`font-inter-italic text-[14.143px] leading-[21.214px] ${valid ? 'text-[#9c855f]' : 'text-[#a8452f]'}`}>
              NOTE: Total Percentage must be exactly 100%{valid ? '' : ` (currently ${total}%)`}
            </p>
          </div>
        </div>
      </Group>

      <Group title="Semester & Goal">
        <div className="flex flex-col gap-[14px]">
          <div>
            <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Semester & School year</p>
            <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Set your current Semester & School year </p>
          </div>
          <div className="flex flex-wrap gap-[30px]">
            <label className="flex flex-col gap-[6px]">
              <span className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Semester</span>
              <TextBox label="Semester" w={112} value={st.semesterLabel} onChange={(v) => set('semesterLabel', v)} />
            </label>
            <div className="flex flex-col gap-[6px]">
              <span className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">School year</span>
              <div className="flex items-center gap-[4px]">
                <TextBox label="School year start" w={67} value={y1 ?? ''} onChange={(v) => set('schoolYear', `${v}–${y2 ?? ''}`)} />
                <span className="text-[#9c855f]">-</span>
                <TextBox label="School year end" w={67} value={y2 ?? ''} onChange={(v) => set('schoolYear', `${y1 ?? ''}–${v}`)} />
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-[14px]">
          <div>
            <p className="font-inter-medium text-[16.084px] leading-[24.125px] text-[#2c293e]">Grade Target Goal</p>
            <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Customize your Grade Target Goal per subject or for the semester</p>
          </div>
          <div className="flex flex-col gap-[10px] sm:pl-[3px]">
            <label className="flex items-center gap-[20px]">
              <span className="font-inter-semibold w-[54px] text-[16.084px] leading-[24.125px] text-[#2c293e]">Subject</span>
              <Select label="Subject for target goal" w={170} value={goalTarget} onChange={setGoalTarget} options={subjectOptions({ value: SEMESTER_KEY, label: 'Whole semester' })} />
            </label>
            <label className="flex items-center gap-[20px]">
              <span className="font-inter-regular w-[54px] text-[14.143px] text-[#2c293e]">Goal</span>
              <NumBox
                label="Goal"
                value={goal}
                min={50}
                max={100}
                onCommit={(v) => {
                  update((d) => {
                    if (goalSubject) {
                      const s = d.subjects.find((x) => x.id === goalSubject.id)
                      if (s) s.goal = v
                    } else d.settings.targetGoal = v
                  })
                  toast(`Target goal set to ${v}%`)
                }}
              />
            </label>
            <label className="flex items-center gap-[20px]">
              <span className="font-inter-regular w-[54px] whitespace-nowrap text-[14.143px] text-[#2c293e]">Final Grade</span>
              <input aria-label="Final grade" readOnly value={finalGrade == null ? '—' : formatGrade(finalGrade, st.gradeSystem).replace('%', '')} className="font-inter-regular ml-[12px] h-[34px] w-[67px] rounded-[10px] border border-[#756046] bg-[#fdfdfd] text-center text-[14px] text-[#2c293e] outline-none" />
            </label>
          </div>
        </div>
      </Group>

      <Group title="Smart Suggestion">
        <Row label="Score Suggestions" desc="Show the minimum score needed on the next quiz/activity/exam/homework to hit your goal">
          <Check label="Score Suggestions" on={st.suggestRequiredScore} onChange={(v) => set('suggestRequiredScore', v)} />
        </Row>
        <Row label="Study Suggestions" desc="Show study recommendations on your dashboard">
          <Check label="Study Suggestions" on={st.smartSuggestions} onChange={(v) => set('smartSuggestions', v)} />
        </Row>
        <Row label="Priority Subject Alerts" desc="Highlight subjects falling behind your target grade or passing threshold">
          <Check label="Priority Subject Alerts" on={st.suggestBelowTarget} onChange={(v) => set('suggestBelowTarget', v)} />
        </Row>
        <Row label="Daily Quest Pairing" desc="Automatically suggest Pomodoro study sessions for your lowest-performing subjects">
          <Check label="Daily Quest Pairing" on={st.questPairing} onChange={(v) => set('questPairing', v)} />
        </Row>
      </Group>
    </>
  )
}

/* ---------- My account ---------- */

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
        <Row label="Display name" desc="Shown on your profile, friends list and leaderboards">
          <TextBox label="Display name" value={name} onChange={setName} />
        </Row>
        <Row label="Username" desc="Friends search for you by this name">
          <TextBox label="Username" value={username} onChange={(v) => setUsername(v.replace(/^@/, ''))} />
        </Row>
        <Row label="Email address" desc="Used to log in to Gradey">
          <TextBox label="Email" type="email" value={email} onChange={setEmail} />
        </Row>
        {err && <p className="font-inter-medium text-[14px] text-[#a8452f]">{err}</p>}
        <div className="flex justify-end">
          <Btn
            onClick={() => {
              if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) return setErr('Username must be 3–20 letters, numbers, dots or underscores.')
              const e = updateAccount(account.id, { username, email: email.trim().toLowerCase() })
              if (e) return setErr(e)
              setErr('')
              update((d) => void (d.profile.displayName = name.trim() || username))
              refresh()
              toast('Account updated')
            }}
          >
            Save account
          </Btn>
        </div>
      </Group>
      <Group title="Security">
        <Row label="Current password">
          <TextBox label="Current password" type="password" value={pw.cur} onChange={(v) => setPw({ ...pw, cur: v })} />
        </Row>
        <Row label="New password" desc="At least 6 characters">
          <TextBox label="New password" type="password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} />
        </Row>
        <div className="flex justify-end">
          <Btn
            v="ghost"
            disabled={!pw.cur || !pw.next}
            onClick={async () => {
              const e = await changePassword(account.id, pw.cur, pw.next)
              if (e) return toast(e)
              setPw({ cur: '', next: '' })
              toast('Password changed')
            }}
          >
            Update password
          </Btn>
        </div>
        <Row label="Delete account" desc="Permanently remove your account, grades, journeys and progress">
          <Btn v="danger" onClick={() => setConfirmDelete(true)}>
            Delete account
          </Btn>
        </Row>
      </Group>
      {confirmDelete && (
        <Dialog eyebrow="MY ACCOUNT" title="Delete your account?" onClose={() => setConfirmDelete(false)} width={460} description="This permanently removes your account and every piece of saved progress. This can't be undone.">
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
