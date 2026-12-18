import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import JourneyMap, { mapVariant, type FocusRequest } from '../components/JourneyMap'
import Leaderboard from '../components/Leaderboard'
import UploadPage, { type SubmissionPayload } from '../components/UploadPage'
import { Btn, Input, Label } from '../components/ui'
import { STAGE_NAMES, type LevelStatus, type Stage } from '../data/levels'
import { api } from '../lib/api'
import { grantExp, log, useUser } from '../lib/AppContext'
import { uid } from '../lib/db'
import { deleteFileBlob, formatSize, openFile, toFileMetas } from '../lib/files'
import {
  achievements,
  confirmDelete,
  DAILY_EXP_LEVELS,
  FINAL_EXP,
  journeyLevelsDoneToday,
  LEVEL_EXP,
  MAX_LEVELS,
  renameTrack,
  trackToLevels,
} from '../lib/game'
import { tr, trn } from '../lib/i18n'
import type { FileMeta, StudentCard, Subject, Track } from '../lib/types'
import CompanionModal from '../modals/CompanionModal'

/** Runs `mid` behind the cloud curtain. False when the curtain is still busy with something else, so nothing ran. */
type WithClouds = (mid: () => void, after?: () => void) => boolean

const trackName = (t: Track) => t.topic || t.title || tr('Untitled track')

/** Track menu, grouped by subject because a subject can have several tracks. */
function TrackPicker({
  tracks,
  subjects,
  current,
  onChange,
}: {
  tracks: Track[]
  subjects: Subject[]
  current: Track
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const groups = new Map<string, Track[]>()
  for (const t of tracks) {
    const s = subjects.find((x) => x.id === t.subjectId)
    const label = s ? (s.code ? `${s.code} · ${s.name}` : s.name) : tr('Other')
    groups.set(label, [...(groups.get(label) ?? []), t])
  }

  return (
    <div ref={ref} className="dropdown">
      <button
        type="button"
        aria-label={tr('Switch track, now on {track}', { track: trackName(current) })}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="btn btn-light btn-sm journey-track-select d-flex align-items-center justify-content-between gap-2"
      >
        <span className="text-truncate">{trackName(current)}</span>
        <img alt="" width={12} height={8} className="chevron" src="/assets/46f47ef108d84a4f.svg" />
      </button>
      {open && (
        <div role="listbox" aria-label={tr('Tracks')} className="dropdown-menu show journey-track-menu anim-card-pop" data-bs-popper="static">
          {[...groups].map(([label, list]) => (
            <div key={label} role="group" aria-label={label}>
              <p className="dropdown-header eyebrow text-truncate">{label}</p>
              {list.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="option"
                  aria-selected={t.id === current.id}
                  onClick={() => {
                    setOpen(false)
                    onChange(t.id)
                  }}
                  className={`dropdown-item d-flex align-items-center justify-content-between gap-2 ${t.id === current.id ? 'active' : ''}`}
                >
                  <span className="text-truncate">{trackName(t)}</span>
                  {t.id === current.id && <span className="fw-bold text-success">✓</span>}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Journey({ withClouds }: { withClouds: WithClouds }) {
  const { data, allData, update, saveNow, account, toast } = useUser()
  const track = data.tracks.find((t) => t.id === data.activeTrackId) ?? data.tracks[0] ?? null
  const subject = track ? data.subjects.find((s) => s.id === track.subjectId) ?? null : null
  const levels = useMemo(() => (track ? trackToLevels(track) : []), [track])
  const [view, setView] = useState<'map' | 'upload'>('map')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [focus, setFocus] = useState<FocusRequest>({ id: null, key: 0, smooth: false })
  const [claimFx, setClaimFx] = useState<{ id: number; key: number } | null>(null)
  const [board, setBoard] = useState(false)
  const [panel, setPanel] = useState<null | 'levels' | 'files' | 'badges'>(() =>
    sessionStorage.getItem('gradey:show-materials') === '1' ? 'files' : null,
  )
  useEffect(() => sessionStorage.removeItem('gradey:show-materials'), [])
  const [companion, setCompanion] = useState(false)
  const submittingRef = useRef(false)

  const currentIdx = track ? track.levels.findIndex((l) => !l.done) : -1
  const statusOf = useCallback(
    (id: number): LevelStatus => {
      const l = track?.levels[id - 1]
      if (!l) return 'locked'
      return l.done ? 'completed' : id - 1 === currentIdx ? 'available' : 'locked'
    },
    [track, currentIdx],
  )
  const focusOn = (id: number | null, smooth: boolean) => setFocus((f) => ({ id, key: f.key + 1, smooth }))

  useEffect(() => {
    if (!track) return
    focusOn(currentIdx >= 0 ? currentIdx + 1 : track.levels.length, false)
    setSelectedId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track?.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setSelectedId(null)
      setBoard(false)
      setPanel(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const [students, setStudents] = useState<StudentCard[]>([])
  useEffect(() => {
    if (!board) return
    let current = true
    saveNow().then(async () => {
      const res = await api<StudentCard[]>('GET', '/api/friends/leaderboard?everyone=true')
      if (!current) return
      if (res.data) setStudents(res.data)
      else toast(res.error)
    })
    return () => {
      current = false
    }
  }, [board, saveNow, toast])

  const switchTrack = (id: string) => {
    if (id === track?.id) return
    withClouds(() => {
      update((d) => void (d.activeTrackId = id))
      setPanel(null)
      setBoard(false)
    })
  }

  const selectLevel = (id: number) => {
    if (selectedId === id) return setSelectedId(null)
    setSelectedId(id)
    focusOn(id, true)
  }

  const selectStage = (stage: Stage) => {
    const inStage = levels.filter((l) => l.stage === stage)
    if (!inStage.length) return toast(tr('No levels in the {stage} yet', { stage: tr(STAGE_NAMES[stage]) }))
    const target = inStage.find((l) => statusOf(l.id) === 'available') ?? inStage[inStage.length - 1]
    setSelectedId(target.id)
    focusOn(target.id, true)
  }

  const start = (id: number) => {
    if (statusOf(id) !== 'available') return
    withClouds(() => {
      setActiveId(id)
      setView('upload')
    })
  }

  const back = () =>
    withClouds(() => {
      setView('map')
      focusOn(activeId, false)
      setActiveId(null)
    })

  const submit = async (id: number, payload: SubmissionPayload) => {
    if (!track || submittingRef.current) return
    submittingRef.current = true
    try {
      const metas = await toFileMetas(payload.files)
      const final = id === track.levels.length
      const limited = journeyLevelsDoneToday(allData) >= DAILY_EXP_LEVELS
      const amount = limited ? 0 : final ? FINAL_EXP : LEVEL_EXP
      const lvl = track.levels[id - 1]
      const started = withClouds(
        () => {
          update((d) => {
            const t = d.tracks.find((x) => x.id === track.id)
            const l = t?.levels[id - 1]
            if (!t || !l || l.done) return
            l.done = true
            l.completedAt = new Date().toISOString()
            l.files = metas
            l.sources = payload.sources
            l.writtenWork = payload.writtenWork
            if (!limited) grantExp(d, amount, final ? tr('Final stage: {title}', { title: lvl.title }) : tr('Level: {title}', { title: lvl.title }))
            const values = { n: id, title: lvl.title, exp: amount }
            log(
              d,
              final ? tr('Conquered final stage “{title}” (+{exp} EXP)', values) : tr('Completed Level {n} “{title}” (+{exp} EXP)', values),
              'journey',
            )
          })
          setView('map')
          setActiveId(null)
          setSelectedId(id)
          focusOn(id, false)
          submittingRef.current = false
        },
        () => {
          if (limited) toast(tr('Level complete! Only the first {n} levels of a day earn EXP.', { n: DAILY_EXP_LEVELS }))
          else if (data.settings.expPopups) setClaimFx({ id, key: Date.now() })
        },
      )
      if (!started) submittingRef.current = false
    } catch {
      submittingRef.current = false
      toast(tr('Could not save your submission — please try again.'))
    }
  }

  if (!track) {
    return (
      <div className="journey-empty flex-grow-1 d-flex align-items-center justify-content-center p-3">
        <img alt="" className="pixelated position-absolute top-0 start-0 w-100 h-100 object-fit-cover opacity-50" src="/assets/84d8a.png" />
        <div className="journey-empty-card anim-card-pop text-center">
          <p className="font-zilla fs-3">{tr('NO JOURNEY YET')}</p>
          <p className="my-3 text-body-secondary">
            {tr('Create a study track from your subject, topic, and lesson materials. Every subject gets its own leveled learning path.')}
          </p>
          <Btn v="emerald" size="lg" onClick={() => setCompanion(true)}>
            {tr('Create My Track')}
          </Btn>
        </div>
        {companion && <CompanionModal onClose={() => setCompanion(false)} onCreated={() => setPanel('files')} />}
      </div>
    )
  }

  const active = levels.find((l) => l.id === activeId) ?? null

  return (
    <main className="journey-stage">
      <JourneyMap
        levels={levels}
        title={track.title}
        mapIndex={track.mapIndex}
        ambient={data.settings.ambientMotion}
        confetti={data.settings.confetti}
        statusOf={statusOf}
        selectedId={selectedId}
        focus={focus}
        claimFx={claimFx}
        onSelectLevel={selectLevel}
        onSelectStage={selectStage}
        onCloseCard={() => setSelectedId(null)}
        onStart={start}
        onOpenLeaderboard={() => setBoard((b) => !b)}
      />

      {/* Journey toolbar */}
      <div className="journey-toolbar d-flex flex-wrap align-items-center gap-2 p-2">
        <TrackPicker tracks={data.tracks} subjects={data.subjects} current={track} onChange={switchTrack} />
        <span className="d-none d-md-inline px-1 small fw-semibold text-primary-emphasis">{tr(mapVariant(track.mapIndex).name)}</span>
        <Btn v={panel === 'levels' ? 'chipOn' : 'chip'} size="sm" onClick={() => setPanel(panel === 'levels' ? null : 'levels')}>
          {tr('Levels')}
        </Btn>
        <Btn v={panel === 'files' ? 'chipOn' : 'chip'} size="sm" onClick={() => setPanel(panel === 'files' ? null : 'files')}>
          {tr('Study files')}
        </Btn>
        <Btn v={panel === 'badges' ? 'chipOn' : 'chip'} size="sm" onClick={() => setPanel(panel === 'badges' ? null : 'badges')}>
          {tr('Badges')}
        </Btn>
        <Btn size="sm" onClick={() => setCompanion(true)} aria-label={tr('New track')} title={tr('New track')}>
          +
        </Btn>
      </div>

      {panel && <JourneyPanel key={track.id} tab={panel} track={track} onClose={() => setPanel(null)} />}

      {view === 'upload' && active && (
        <UploadPage
          level={active}
          subjectName={subject?.name ?? track.title}
          subjectCode={subject?.code}
          topic={track.topic}
          referenceMaterials={track.materials}
          onBack={back}
          onSubmit={(payload) => submit(active.id, payload)}
        />
      )}

      <Leaderboard
        open={board}
        rows={students.map((s) => ({ id: s.id, name: s.displayName, level: s.level, exp: s.exp, you: s.id === account.id }))}
        onClose={() => setBoard(false)}
      />
      {companion && <CompanionModal onClose={() => setCompanion(false)} onCreated={() => setPanel('files')} />}
    </main>
  )
}

function FileRow({ f, onRemove }: { f: FileMeta; onRemove?: () => void }) {
  const { toast } = useUser()
  const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
  return (
    <li className="d-flex align-items-center gap-3 rounded-2 border bg-white px-3 py-2">
      <span className="file-ext">{ext}</span>
      <div className="flex-grow-1 overflow-hidden">
        {f.dataUrl || f.stored ? (
          <button
            type="button"
            onClick={() => openFile(f).then((ok) => ok || toast(tr('This file is no longer available on this device.')))}
            className="btn btn-link d-block w-100 p-0 text-success text-truncate"
          >
            {f.label || f.name}
          </button>
        ) : (
          <p className="fw-semibold text-truncate">{f.label || f.name}</p>
        )}
        <p className="small text-body-tertiary">
          {formatSize(f.size)}
          {!f.dataUrl && !f.stored && ` · ${tr('name only')}`}
        </p>
      </div>
      {onRemove && <button type="button" aria-label={tr('Remove {item}', { item: f.label || f.name })} onClick={onRemove} className="btn-close" />}
    </li>
  )
}

function JourneyPanel({ tab, track, onClose }: { tab: 'levels' | 'files' | 'badges'; track: Track; onClose: () => void }) {
  const { allData, update, toast } = useUser()
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ title: '', task: '' })
  const [uploading, setUploading] = useState(0)
  const [topic, setTopic] = useState(track.topic)

  const mut = (fn: (t: Track) => void) =>
    update((d) => {
      const found = d.tracks.find((t) => t.id === track.id)
      if (found) fn(found)
    })
  const saveTopic = () => {
    const next = topic.trim()
    setTopic(next || track.topic)
    if (!next || next === track.topic) return
    mut((t) => renameTrack(t, next))
    toast(tr('Track name and milestones updated'))
  }
  const addFiles = async (picked: File[]) => {
    if (!picked.length) return
    setUploading(picked.length)
    try {
      const metas = await toFileMetas(picked)
      mut((t) => void t.materials.push(...metas))
      toast(trn(metas.length, '{n} study material added', '{n} study materials added'))
    } catch {
      toast(tr('Could not add those files — please try again.'))
    } finally {
      setUploading(0)
    }
  }

  const stages: Stage[] = ['forest', 'ocean', 'desert', 'castle']
  const lv = trackToLevels(track)
  const earned = achievements(allData).filter((a) => a.earned)

  return (
    <aside className="journey-panel d-flex flex-column anim-page-in">
      <div className="journey-panel-header d-flex align-items-center justify-content-between gap-2 px-3 py-2">
        <h2 className="font-zilla h3">
          {tab === 'levels' ? tr('EDIT LEVELS') : tab === 'files' ? tr('STUDY & SUBMITTED FILES') : tr('STAGE BADGES')}
        </h2>
        <button type="button" aria-label={tr('Close panel')} onClick={onClose} className="btn-close" />
      </div>

      <div className="gradey-scroll flex-grow-1 overflow-auto p-3">
        <div className="mb-3">
          <Label>{tr('Track topic')}</Label>
          <Input
            aria-label={tr('Track topic')}
            maxLength={120}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onBlur={saveTopic}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </div>
        {tab === 'levels' && (
          <ol className="list-unstyled vstack gap-2">
            {track.levels.map((l, i) => {
              const final = i === track.levels.length - 1
              return (
                <li key={l.id} className={`rounded-2 border bg-white p-2 px-3 ${l.done ? 'border-success-subtle' : ''}`}>
                  {editing === l.id ? (
                    <div className="vstack gap-2">
                      <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label={tr('Level title')} />
                      <Input value={draft.task} onChange={(e) => setDraft({ ...draft, task: e.target.value })} aria-label={tr('Level task')} />
                      <div className="d-flex justify-content-end gap-2">
                        <Btn v="ghost" size="sm" onClick={() => setEditing(null)}>
                          {tr('Cancel')}
                        </Btn>
                        <Btn
                          size="sm"
                          disabled={!draft.title.trim()}
                          onClick={() => {
                            mut((t) => Object.assign(t.levels[i], { title: draft.title.trim(), task: draft.task.trim() }))
                            setEditing(null)
                          }}
                        >
                          {tr('Save')}
                        </Btn>
                      </div>
                    </div>
                  ) : (
                    <div className="d-flex align-items-start gap-2">
                      <span className="font-zilla level-number">{final ? '★' : i + 1}</span>
                      <div className="flex-grow-1">
                        <p className="fw-semibold">{l.title}</p>
                        <p className="small text-body-tertiary">
                          {tr(STAGE_NAMES[lv[i].stage])} · +{final ? FINAL_EXP : LEVEL_EXP} EXP
                          {l.done && ` · ${tr('Completed')}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(l.id)
                          setDraft({ title: l.title, task: l.task })
                        }}
                        className="btn btn-link btn-sm p-0"
                      >
                        {tr('Edit')}
                      </button>
                      {!final && track.levels.length > 2 && (
                        <button
                          type="button"
                          onClick={() => confirmDelete(tr('level “{title}”', { title: l.title })) && mut((t) => void t.levels.splice(i, 1))}
                          className="btn btn-link btn-sm p-0 text-danger"
                        >
                          {tr('Delete')}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
            <Btn
              v="dark"
              size="sm"
              disabled={track.levels.length >= MAX_LEVELS}
              onClick={() => {
                const id = uid()
                const blank = {
                  title: tr('New level {n}', { n: track.levels.length }),
                  task: tr('Describe what to practice or submit in this level'),
                }
                mut((t) =>
                  void t.levels.splice(t.levels.length - 1, 0, {
                    id,
                    ...blank,
                    done: false,
                    files: [],
                  }),
                )
                setEditing(id)
                setDraft(blank)
              }}
            >
              {track.levels.length >= MAX_LEVELS ? tr('{n} levels is the maximum', { n: MAX_LEVELS }) : tr('+ Add level')}
            </Btn>
          </ol>
        )}

        {tab === 'files' && (
          <div className="vstack gap-4">
            <div>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <p className="fw-bold">{tr('Reference materials')}</p>
                <label className={`btn btn-primary btn-sm ${uploading ? 'disabled' : ''}`}>
                  {uploading ? tr('Uploading…') : tr('+ Add files')}
                  <input
                    type="file"
                    multiple
                    disabled={!!uploading}
                    className="d-none"
                    onChange={(e) => {
                      addFiles(Array.from(e.target.files ?? []))
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
              {track.materials.length ? (
                <ul className="list-unstyled vstack gap-2">
                  {track.materials.map((f) => (
                    <FileRow
                      key={f.id}
                      f={f}
                      onRemove={() => {
                        mut((t) => void (t.materials = t.materials.filter((x) => x.id !== f.id)))
                        deleteFileBlob(f.id)
                      }}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-body-tertiary">{tr('No study materials yet. Add lesson notes or slides to keep them handy.')}</p>
              )}
            </div>

            <div className="vstack gap-2">
              <p className="fw-bold">{tr('Completed level submissions')}</p>
              {track.levels.some((l) => l.done) ? (
                track.levels
                  .filter((l) => l.done)
                  .map((l) => (
                    <div key={l.id} className="vstack gap-2 rounded-2 border bg-body-tertiary p-3">
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <p className="small fw-bold text-truncate">{l.title}</p>
                        <span className="badge rounded-pill bg-success-subtle text-success">{tr('Completed')}</span>
                      </div>
                      {l.files.length > 0 && (
                        <ul className="list-unstyled vstack gap-1">
                          {l.files.map((f) => (
                            <FileRow key={f.id} f={f} />
                          ))}
                        </ul>
                      )}
                      {l.sources && l.sources.length > 0 && (
                        <p className="small text-truncate text-body-secondary">{tr('Sources: {list}', { list: l.sources.join(' · ') })}</p>
                      )}
                    </div>
                  ))
              ) : (
                <p className="text-body-tertiary">{tr('Complete a level to see your submissions here.')}</p>
              )}
            </div>
          </div>
        )}

        {tab === 'badges' && (
          <div className="vstack gap-3">
            <div className="row row-cols-2 g-2">
              {stages.map((s) => {
                const inStage = lv.filter((l) => l.stage === s)
                const done = inStage.length > 0 && inStage.every((l) => track.levels[l.id - 1].done)
                return (
                  <div key={s} className="col">
                    <div className={`rounded-2 border p-3 text-center ${done ? 'border-success-subtle bg-success-subtle' : 'bg-white'}`}>
                      <img
                        alt=""
                        width={48}
                        height={48}
                        className="pixelated"
                        style={{ filter: done ? undefined : 'grayscale(1) opacity(0.5)' }}
                        src={inStage[0]?.colorIcon ?? '/assets/c615a.png'}
                      />
                      <p className="font-zilla fs-6 mt-1">{tr(STAGE_NAMES[s])}</p>
                      <p className="small text-body-tertiary">
                        {inStage.length
                          ? tr('{done}/{total} cleared', {
                              done: inStage.filter((l) => track.levels[l.id - 1].done).length,
                              total: inStage.length,
                            })
                          : tr('No levels')}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>

            <div>
              <p className="mb-2 fw-bold">{tr('Earned badges')}</p>
              {earned.length ? (
                <div className="d-flex flex-wrap gap-2">
                  {earned.map((a) => (
                    <span key={a.id} title={a.desc} className="badge rounded-pill d-inline-flex align-items-center gap-2 border bg-white text-body">
                      <img alt="" width={20} height={20} className="pixelated" src={a.icon} />
                      {a.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-body-tertiary">{tr('Complete levels to unlock stage badges.')}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
