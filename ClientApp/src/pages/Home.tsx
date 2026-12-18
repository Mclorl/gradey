import { useEffect, useRef, useState } from 'react'
import { CharacterSprite } from '../components/Character'
import { ClassIcon } from '../components/ClassArt'
import PixelLandscape, { HOME_LANDSCAPE } from '../components/PixelLandscape'
import { Btn, Card, Check, Progress } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { today, uid } from '../lib/db'
import { toFileMetas } from '../lib/files'
import {
  className,
  dailyQuests,
  DEFAULT_LEVELS,
  formatDate,
  formatGrade,
  generateTrack,
  sortTodos,
  stats,
  streak,
  subjectGrade,
  subjectLabel,
  suggestions,
  type Suggestion,
} from '../lib/game'
import { usePomodoro, expForFocusSeconds } from '../lib/PomodoroContext'
import type { Page } from '../lib/types'
import SuggestionsModal from '../modals/SuggestionsModal'
import { AddTaskModal, FilterModal, HistoryModal } from '../modals/TodoModals'

function StreakPill({ days }: { days: number }) {
  return (
    <span className="badge rounded-pill streak-badge">
      <img alt="" width={12} height={14} src="/assets/f758d2d3b5077dc8.svg" />
      {days}-Day Streak
    </span>
  )
}

function formatQuestTimer(seconds: number, live: boolean) {
  const total = Math.max(0, Math.ceil(seconds))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return live || total < 60 ? `${mm}:${ss}` : `${Math.round(total / 60)}m`
}

function JourneyHeroRow() {
  const { data, account } = useUser()
  const s = stats(data.exp)
  const pct = Math.min(100, (s.into / s.need) * 100)
  const remaining = s.need - s.into

  return (
    <div className="row g-3">
      {/* Dark Journey Progress Card */}
      <div className="col-lg-5">
        <div data-bs-theme="dark" className="card shadow h-100">
          <div className="card-body d-flex flex-column justify-content-between gap-4">
            <div className="d-flex align-items-start justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3 overflow-hidden">
                <ClassIcon id={data.profile.classId} size={62} on />
                <div className="overflow-hidden">
                  <p className="h3 text-truncate">{data.profile.displayName}</p>
                  <p className="small text-body-secondary text-truncate">@{account.username}</p>
                </div>
              </div>
              <CharacterSprite avatar={data.profile.avatar} pose="jump" className="hero-sprite" />
            </div>

            <div>
              <div className="d-flex align-items-baseline justify-content-between gap-2">
                <span className="fw-semibold">
                  Level {s.level} {className(data.profile.classId)}
                </span>
                <span className="small text-body-secondary">
                  {s.into} / {s.need} XP
                </span>
              </div>
              <Progress sheen value={pct} label="EXP to next level" className="mt-2 mb-3" />
              <div className="d-flex align-items-center justify-content-between">
                <StreakPill days={streak(data.heatmap)} />
                <span className="small text-body-secondary">
                  HP {s.hp} · Mana {s.mana}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pixel Road to Next Level */}
      <div className="col-lg-7">
        <div className="card h-100">
          <div className="card-body d-flex flex-column justify-content-center">
            <div className="d-flex align-items-baseline justify-content-between gap-3">
              <p className="h5">Your Gradey Journey</p>
              <p className="small fw-semibold text-primary-emphasis">{remaining} XP to next level</p>
            </div>

            <div aria-hidden className="pixel-road my-3">
              {/* Pixel ground road */}
              <img alt="" src="/assets/44072bc4a69240de.svg" className="pixel-road-ground" />
              {/* Grass / path accents */}
              <img alt="" src="/assets/2e745aa9bd4ac191.svg" className="pixel-road-grass" />
              {/* Floating coins */}
              <img alt="" src="/assets/97b7ea95649b91f3.svg" className="pixel-road-coin anim-coin-bob" style={{ left: '28%' }} />
              <img
                alt=""
                src="/assets/97b7ea95649b91f3.svg"
                className="pixel-road-coin anim-coin-bob"
                style={{ left: '56%', animationDelay: '-2.5s' }}
              />
              {/* Goal flag */}
              <img alt="" src="/assets/b980b191a92e5b9b.svg" className="pixel-road-flag" />
              {/* Running character sprite along road */}
              <div
                className="pixel-road-runner"
                style={{ left: `calc(14px + ${Math.min(0.84, s.into / s.need)} * (100% - 104px))` }}
              >
                <CharacterSprite avatar={data.profile.avatar} pose="run" className="w-100 h-100" />
              </div>
            </div>

            <div className="d-flex align-items-center justify-content-between eyebrow">
              <span>Level {s.level}</span>
              <span>Level {s.level + 1}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function StudyCompanionBanner({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, allData, archive, update, toast } = useUser()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const steps = [text.trim().length > 0, files.length > 0, done]

  const create = async () => {
    const raw = text.trim()
    if (!raw) return toast('Type a subject or topic first')
    const [subjPart, ...rest] = raw.split(/\s+[—–-]\s+/)
    const topic = rest.join(' — ').trim() || subjPart
    const key = subjPart.trim().toLowerCase()
    const s = data.subjects.find((x) => x.name.toLowerCase() === key || x.code.toLowerCase() === key)
    if (!s && archive) return toast(`“${subjPart}” isn’t a subject in ${archive.label}.`)
    if (!s) {
      toast(`“${subjPart}” isn’t one of your subjects yet. Add it first, then create the journey.`)
      sessionStorage.setItem('gradey:open-add-subject', '1')
      onNavigate('manage')
      return
    }

    setBusy(true)
    const metas = await toFileMetas(files)
    update((d) => {
      const track = generateTrack(s, topic, files, DEFAULT_LEVELS, d.tracks.map((t) => t.mapIndex))
      track.materials = metas
      d.tracks.push(track)
      d.activeTrackId = track.id
      log(d, `Created a Gradey Journey for ${s.name}: ${track.topic}`, 'journey')
      if (allData.tracks.length === 0) grantExp(d, 1, 'First journey created')
    })

    setBusy(false)
    setDone(true)
    toast('Your new Gradey Journey is ready!')
    if (metas.length) sessionStorage.setItem('gradey:show-materials', '1')
    setTimeout(() => onNavigate('journey'), 650)
  }

  return (
    <section className="card card-accent companion overflow-hidden">
      <PixelLandscape a={HOME_LANDSCAPE} opacity={0.7} />

      <div className="card-body position-relative vstack gap-3">
        {/* Top nameplate + 3 step badges */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span data-bs-theme="dark" className="badge rounded-1 bg-dark eyebrow text-wrap text-start">
            Gradey AI · Your Study Companion
          </span>
          <div className="d-flex flex-wrap align-items-center gap-2">
            {[
              ['01', 'Subject', steps[0]],
              ['02', 'Materials', steps[1]],
              ['03', 'Your Track', steps[2]],
            ].map(([n, lbl, on]) => (
              <span
                key={n as string}
                className={`badge rounded-1 border text-uppercase ${
                  on ? 'border-primary bg-primary text-body' : 'bg-body-secondary text-body-secondary'
                }`}
              >
                {n} {lbl}
              </span>
            ))}
          </div>
        </div>

        {/* Heading + copy */}
        <div className="companion-intro">
          <h1>What subject will you learn?</h1>
          <p className="mt-1 text-body-secondary">
            Tell Gradey what you’re studying and attach your lesson notes to generate a step-by-step study track.
          </p>
        </div>

        {/* Composer bar */}
        <div className="composer d-flex flex-column flex-sm-row align-items-sm-center gap-2 p-2">
          <div className="composer-field d-flex flex-grow-1 align-items-center gap-3">
            <button
              type="button"
              aria-label="Add study files"
              onClick={() => input.current?.click()}
              className="btn btn-dark btn-lg btn-icon fs-4 text-warning"
            >
              +
            </button>
            <input
              ref={input}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,image/*,.txt,.md,.cs,.js,.ts,.py"
              className="d-none"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? [])
                if (picked.length) {
                  setFiles((p) => [...p, ...picked])
                }
                e.target.value = ''
              }}
            />
            <div className="flex-grow-1 overflow-hidden">
              <input
                aria-label="Subject or topic"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setDone(false)
                }}
                onKeyDown={(e) => e.key === 'Enter' && create()}
                placeholder="e.g. Computer Programming — C# Fundamentals"
                className="form-control-plaintext p-0 fs-6 fw-medium"
              />
              <p className="small text-truncate text-body-tertiary">
                {files.length
                  ? `${files.length} file${files.length > 1 ? 's' : ''} attached: ${files.map((f) => f.name).join(', ')}`
                  : 'Format: Subject — Specific Topic (optional notes, slides, or syllabus)'}
              </p>
            </div>
          </div>

          <Btn size="lg" disabled={busy} onClick={create}>
            {busy ? 'Creating…' : 'Create my track →'}
          </Btn>
        </div>

        {/* File helper row */}
        <div className="d-flex flex-wrap align-items-center justify-content-between column-gap-3 row-gap-1 small">
          <div className="d-flex flex-wrap align-items-center column-gap-3">
            <button type="button" onClick={() => input.current?.click()} className="btn btn-link btn-sm p-0">
              + Add files: PDF, DOCX, PPTX, TXT, code, or images
            </button>
            {files.length > 0 && (
              <button type="button" onClick={() => setFiles([])} className="btn btn-link btn-sm p-0 text-danger">
                Clear files
              </button>
            )}
          </div>
          <span className="text-body-secondary">
            Uploaded files are not automatically checked — please attach materials related to your lesson.
          </span>
        </div>
      </div>
    </section>
  )
}

const SUBJECT_GRADIENTS = [
  { accent: '#f77d31', to: '#ffe1bd' },
  { accent: '#f59e0b', to: '#ffedc4' },
  { accent: '#286947', to: '#d7eed2' },
]

export default function Home({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, update, toast } = useUser()
  const pomo = usePomodoro()
  const st = data.settings
  const [modal, setModal] = useState<null | 'add' | 'filter' | 'history' | 'suggest'>(() =>
    sessionStorage.getItem('gradey:openAddTask') ? 'add' : null,
  )
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState<'due' | 'intensity'>('due')
  const [spin, setSpin] = useState(0)
  const [hoveredQuestId, setHoveredQuestId] = useState<string | null>(null)

  const quests = dailyQuests(data)
  const doneToday = data.questsDone.date === today() ? data.questsDone.ids : []
  const sugg = suggestions(data)
  const shown: Suggestion[] = sugg.length
    ? [...sugg.slice(spin % sugg.length), ...sugg.slice(0, spin % sugg.length)].slice(0, 2)
    : []

  const matches = (subjectId: string | null) =>
    filter === 'all' ? true : filter === 'personal' ? !subjectId : subjectId === filter
  const open = sortTodos(data.todos.filter((t) => !t.done && matches(t.subjectId)), sort)
  const crossed = st.completedDisplay === 'strike' ? data.todos.filter((t) => t.done && matches(t.subjectId)) : []
  const filterLabel =
    filter === 'all' ? 'All subjects' : filter === 'personal' ? 'Personal' : subjectLabel(data.subjects, filter)

  useEffect(() => {
    sessionStorage.removeItem('gradey:openAddTask')
    const on = () => setModal('add')
    window.addEventListener('gradey:add-task', on)
    return () => window.removeEventListener('gradey:add-task', on)
  }, [])

  const toggleTodo = (id: string, done: boolean) =>
    update((d) => {
      const t = d.todos.find((x) => x.id === id)
      if (!t) return
      t.done = done
      t.completedAt = done ? new Date().toISOString() : undefined
      if (done) log(d, `Crossed off “${t.title}”`, 'todo')
    })

  return (
    <>
      <div className="container-xxl vstack gap-4 px-3 px-sm-4 pt-4 pb-5 anim-page-in">
        {/* Row 1: Journey progress + Pixel road */}
        <JourneyHeroRow />

        {/* Row 2: AI study companion */}
        <StudyCompanionBanner onNavigate={onNavigate} />

        {/* Row 3: Daily Quests + Smart Suggestions | My TO-DO List */}
        <div className="row g-4">
          <div className="col-lg-7 d-flex flex-column gap-4">
            {/* Daily Quests */}
            <Card accent>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-baseline gap-2">
                  <h2>Daily Quests</h2>
                  <span className="small fw-semibold text-primary-emphasis">XP by session length</span>
                </div>
                <Btn v="chip" size="sm" onClick={pomo.openStandalone}>
                  {pomo.hasActiveSession ? 'Resume Pomodoro' : 'Open Pomodoro'}
                </Btn>
              </div>
              <p className="mt-1 text-body-secondary">Complete focus sessions to build your streak and level up.</p>

              <div className="vstack gap-2 mt-3">
                {quests.map((q) => {
                  const done = doneToday.includes(q.id)
                  const activeHere = pomo.session.questId === q.id && pomo.phase === 'focus' && pomo.hasActiveSession && !done
                  const selectedSeconds =
                    pomo.phase === 'focus' && pomo.totalSec > 0 ? pomo.totalSec : pomo.durations.focus * 60
                  const displaySeconds = activeHere ? pomo.left : selectedSeconds
                  const xp = expForFocusSeconds(activeHere ? pomo.totalSec : selectedSeconds)
                  const runningHere = activeHere && pomo.running
                  const pausedHere = activeHere && !pomo.running && !pomo.finished
                  const hovered = hoveredQuestId === q.id
                  const buttonLabel = done
                    ? 'Done ✓'
                    : runningHere
                      ? hovered
                        ? 'Pause'
                        : 'Running'
                      : pausedHere
                        ? hovered
                          ? 'Resume'
                          : 'Paused'
                        : 'Start'
                  return (
                    <div
                      key={q.id}
                      className="d-flex flex-wrap flex-sm-nowrap align-items-center gap-2 gap-sm-3 rounded-2 border bg-body-secondary px-3 py-2"
                    >
                      <div className="flex-grow-1 overflow-hidden">
                        <p className={`fw-semibold text-truncate ${done ? 'text-decoration-line-through opacity-50' : ''}`}>{q.title}</p>
                        <p className="small text-body-secondary">+{xp} XP on completion</p>
                      </div>
                      <div className="d-flex flex-shrink-0 align-items-center gap-3 ms-auto">
                        <span
                          className={`d-inline-flex align-items-center gap-1 small fw-semibold ${
                            activeHere ? 'text-primary-emphasis' : 'text-body-secondary'
                          }`}
                        >
                          <img alt="" width={20} height={16} src="/assets/64ed36d9f5d6730b.svg" />
                          {formatQuestTimer(displaySeconds, activeHere)}
                        </span>
                        <Btn
                          v={done || pausedHere ? 'chip' : runningHere ? 'dark' : 'primary'}
                          size="sm"
                          disabled={done}
                          onMouseEnter={() => setHoveredQuestId(q.id)}
                          onMouseLeave={() => setHoveredQuestId((id) => (id === q.id ? null : id))}
                          onClick={() => {
                            if (activeHere) {
                              if (pomo.finished) pomo.openStandalone()
                              else pomo.toggleRunning()
                              return
                            }
                            pomo.startQuestSession(q)
                          }}
                          title={runningHere ? 'Click to pause' : pausedHere ? 'Click to resume' : undefined}
                          className="quest-btn"
                        >
                          {buttonLabel}
                        </Btn>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Smart Suggestions */}
            <Card accent>
              <div className="d-flex align-items-center justify-content-between gap-2">
                <h2>Smart Suggestions</h2>
                <button
                  type="button"
                  aria-label="Refresh suggestions"
                  onClick={() => setSpin((n) => n + 1)}
                  className="btn btn-light btn-sm btn-icon"
                  style={{ transform: `rotate(${spin * 360}deg)`, transition: 'transform 0.5s' }}
                >
                  <img alt="" width={16} height={16} src="/assets/bf4aa6a2997f3c2d.svg" />
                </button>
              </div>

              <div className="vstack gap-2 my-3">
                {!st.smartSuggestions ? (
                  <div className="rounded-2 border bg-body-secondary px-3 py-2 text-body-secondary">
                    Study Suggestions are off.{' '}
                    <button type="button" onClick={() => onNavigate('settings')} className="btn btn-link p-0 align-baseline">
                      Enable in Academic Preferences
                    </button>
                  </div>
                ) : shown.length === 0 ? (
                  <div className="rounded-2 border bg-body-secondary px-3 py-2 text-body-secondary">
                    You’re on track! Record scores or add upcoming tasks to generate personalized study tips.
                  </div>
                ) : (
                  shown.map((x) => (
                    <div
                      key={x.id}
                      className="d-flex align-items-center gap-3 rounded-2 border bg-body-secondary px-3 py-2 anim-card-pop"
                    >
                      <img
                        alt=""
                        width={28}
                        height={28}
                        src={x.cue === 'TARGET SCORE' ? '/assets/193ec1a351800536.svg' : '/assets/2d93dfff9d7d548e.svg'}
                      />
                      <div className="overflow-hidden">
                        <p className="fw-bold text-truncate">{x.subject}</p>
                        <p className="small text-truncate text-body-secondary">{x.headline}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <Btn className="w-100" onClick={() => setModal('suggest')}>
                View Detailed Recommendations
              </Btn>
            </Card>
          </div>

          {/* My TO-DO List */}
          <div className="col-lg-5">
            <Card accent bodyClassName="d-flex flex-column">
              <h2>My TO-DO List</h2>

              <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => setModal('filter')}
                  className="btn btn-outline-dark rounded-pill todo-filter d-flex flex-grow-1 align-items-center justify-content-between gap-2"
                >
                  <span className="text-truncate">{filterLabel}</span>
                  <img alt="" width={10} height={8} src="/assets/096de325c0263238.svg" />
                </button>
                <button
                  type="button"
                  aria-label="Completion history"
                  title="Completion history"
                  onClick={() => setModal('history')}
                  className="btn btn-dark btn-icon rounded-circle"
                >
                  <img alt="" width={16} height={16} src="/assets/d654dce767fb6026.svg" />
                </button>
                <Btn className="rounded-pill" onClick={() => setModal('add')}>
                  + Add task
                </Btn>
              </div>

              <hr />

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="eyebrow">Open Tasks ({open.length})</span>
                <div role="group" aria-label="Sort tasks" className="d-flex align-items-center gap-1">
                  <span className="eyebrow me-1">Sort</span>
                  {(['due', 'intensity'] as const).map((by) => (
                    <Btn key={by} v={sort === by ? 'chipOn' : 'chip'} size="sm" aria-pressed={sort === by} onClick={() => setSort(by)}>
                      {by === 'due' ? 'Due date' : 'Intensity'}
                    </Btn>
                  ))}
                </div>
              </div>

              <div className="todo-list gradey-scroll vstack gap-2 mt-2 overflow-auto">
                {open.length === 0 && crossed.length === 0 && (
                  <div className="empty-state my-auto py-5">
                    <p className="fw-semibold">No open tasks</p>
                    <p className="mt-1 small text-body-tertiary">Tap “+ Add task” to plan your next study item.</p>
                  </div>
                )}
                {[...open, ...crossed].map((t) => (
                  <div
                    key={t.id}
                    className={`d-flex align-items-center gap-3 rounded-2 border bg-body-tertiary px-3 py-2 anim-card-pop ${
                      t.done ? 'opacity-50' : ''
                    }`}
                  >
                    <Check
                      on={t.done}
                      label={`${t.done ? 'Reopen' : 'Complete'} ${t.title}`}
                      onChange={(v) => {
                        toggleTodo(t.id, v)
                        if (v && st.completedDisplay === 'history') toast('Task completed — moved to history')
                      }}
                    />
                    <div className="flex-grow-1 overflow-hidden">
                      <p className={`fw-semibold text-truncate ${t.done ? 'text-decoration-line-through' : ''}`}>{t.title}</p>
                      <p className="small fw-semibold text-primary-emphasis">
                        {subjectLabel(data.subjects, t.subjectId)}{' '}
                        <span className="fw-medium text-capitalize text-body-secondary">· {t.intensity}</span>
                      </p>
                    </div>
                    <p
                      className={`small fw-semibold text-nowrap ${
                        !t.done && t.deadline < today() ? 'text-danger' : 'text-body-secondary'
                      }`}
                    >
                      {formatDate(t.deadline)}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Row 4: Your subjects */}
        <section>
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <h2>Your subjects</h2>
            <button type="button" onClick={() => onNavigate('manage')} className="btn btn-link p-0">
              Manage subjects →
            </button>
          </div>

          <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 anim-stagger">
            {data.subjects.length === 0 ? (
              <div className="col">
                <button type="button" onClick={() => onNavigate('manage')} className="empty-state subject-tile gradey-card-hover">
                  <span className="h4">No subjects yet</span>
                  <span className="small text-body-secondary">Add your courses in Manage subjects or via the Study Companion above.</span>
                </button>
              </div>
            ) : (
              data.subjects.map((s, i) => {
                const tone = SUBJECT_GRADIENTS[i % SUBJECT_GRADIENTS.length]
                const g = subjectGrade(s)
                return (
                  <div key={s.id} className="col">
                    <button
                      type="button"
                      onClick={() => onNavigate('grades')}
                      className="card subject-tile gradey-card-hover"
                      style={{ backgroundImage: `linear-gradient(to bottom, #ffffff, ${tone.to})` }}
                    >
                      <span className="d-flex w-100 align-items-start justify-content-between gap-3">
                        <span className="overflow-hidden">
                          <span className="subject-accent" style={{ background: tone.accent }} />
                          <span className="d-block h4 text-truncate">{s.name}</span>
                          <span className="d-block small text-body-secondary">{s.code || 'No course code'}</span>
                        </span>
                        <span className="fs-4 fw-bold">{g == null ? '—' : formatGrade(g, st.gradeSystem)}</span>
                      </span>
                      <Progress value={g ?? 0} label={`${s.name} grade`} color={tone.accent} className="w-100" />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </section>

        <footer className="pt-3 text-center small text-body-tertiary">Gradey® 2026</footer>
      </div>

      {modal === 'add' && (
        <AddTaskModal
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onSave={(t) =>
            update((d) => {
              d.todos.push({ ...t, id: uid(), done: false })
              log(d, `Added task “${t.title}”`, 'todo')
            })
          }
        />
      )}
      {modal === 'filter' && <FilterModal subjects={data.subjects} onPick={setFilter} onClose={() => setModal(null)} />}
      {modal === 'history' && (
        <HistoryModal
          todos={data.todos}
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onUndo={(id) => toggleTodo(id, false)}
        />
      )}
      {modal === 'suggest' && (
        <SuggestionsModal
          items={sugg}
          onClose={() => setModal(null)}
          onStart={(x) => {
            setModal(null)
            pomo.startQuestSession({
              id: x.id,
              title: x.cue === 'UPCOMING' || x.cue === 'DUE TODAY' ? x.headline : `${x.subject} — ${x.focus} Review`,
              subject: x.subject,
              minutes: x.minutes,
            })
          }}
        />
      )}
    </>
  )
}
