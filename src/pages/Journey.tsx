import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import JourneyMap, { mapVariant, type FocusRequest } from '../components/JourneyMap'
import Leaderboard, { type Row } from '../components/Leaderboard'
import UploadPage from '../components/UploadPage'
import { Btn, Input } from '../components/ui'
import { STAGE_NAMES, type LevelStatus, type Stage } from '../data/levels'
import { grantExp, log, useUser } from '../lib/AppContext'
import { listAccounts, loadData, uid } from '../lib/db'
import { deleteFileBlob, formatSize, openFile, toFileMetas } from '../lib/files'
import { achievements, confirmDelete, DAILY_JOURNEY_TASK_LIMIT, FINAL_EXP, journeyTasksDoneToday, LEVEL_EXP, MAX_LEVELS, stats, trackToLevels } from '../lib/game'
import type { FileMeta, Subject, Track } from '../lib/types'
import CompanionModal from '../modals/CompanionModal'

type WithClouds = (mid: () => void, after?: () => void) => void

function TrackPicker({
  tracks,
  subjects,
  value,
  onChange,
}: {
  tracks: Track[]
  subjects: Subject[]
  value: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = tracks.find((t) => t.id === value) ?? tracks[0] ?? null

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!current) return null

  const subjectLabel = (s: Subject | undefined) => (s ? (s.code ? `${s.code} · ${s.name}` : s.name) : 'Other')
  const grouped = new Map<string, Track[]>()
  for (const t of tracks) {
    const list = grouped.get(t.subjectId) ?? []
    list.push(t)
    grouped.set(t.subjectId, list)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-[220px] shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-[#c48b2d] bg-[#fffdf7] px-3 py-1.5 text-left shadow-[0_2px_0_#c48b2d] transition-colors hover:bg-white"
      >
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-[#2c293e]">{current.topic || current.title}</span>
        <span className={`shrink-0 text-[11px] text-[#84561b] transition-transform ${open ? 'rotate-180' : ''}`}>▼</span>
      </button>
      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-50 mt-2 max-h-[340px] w-[320px] overflow-auto rounded-2xl border-2 border-[#5e422a] bg-[#fff8e6] p-2 shadow-[0_10px_28px_rgba(44,41,62,0.35)]"
        >
          {Array.from(grouped.entries()).map(([subjectId, list]) => {
            const s = subjects.find((x) => x.id === subjectId)
            return (
              <div key={subjectId} className="mb-2 last:mb-0">
                <div className="flex items-center gap-2 rounded-lg bg-[#2c293e] px-2.5 py-1.5">
                  <span className="size-1.5 shrink-0 rounded-full bg-[#ffd470]" />
                  <span className="truncate text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#ffd470]">
                    {subjectLabel(s)}
                  </span>
                </div>
                <div className="mt-1 flex flex-col gap-0.5 pl-2">
                  {list.map((t) => {
                    const active = t.id === current.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChange(t.id)
                          setOpen(false)
                        }}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors ${
                          active ? 'bg-[#ffdf94] text-[#2c293e]' : 'text-[#6d5c45] hover:bg-white'
                        }`}
                      >
                        <span className="truncate">{t.topic || t.title}</span>
                        {active && <span className="ml-auto text-[13px] font-bold text-[#286947]">✓</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}


export default function Journey({ withClouds }: { withClouds: WithClouds }) {
  const { data, update, account, toast } = useUser()
  const track = data.tracks.find((t) => t.id === data.activeTrackId) ?? data.tracks[0] ?? null
  const levels = useMemo(() => (track ? trackToLevels(track) : []), [track])
  const [view, setView] = useState<'map' | 'upload'>('map')
  const [activeId, setActiveId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [focus, setFocus] = useState<FocusRequest>({ id: null, key: 0, smooth: false })
  const [claimFx, setClaimFx] = useState<{ id: number; key: number } | null>(null)
  const [board, setBoard] = useState(false)
  // Home's upload flow asks us to reveal the new journey's study materials.
  const [panel, setPanel] = useState<null | 'levels' | 'files' | 'badges'>(() => (sessionStorage.getItem('gradey:show-materials') === '1' ? 'files' : null))
  useEffect(() => sessionStorage.removeItem('gradey:show-materials'), [])
  const [companion, setCompanion] = useState(false)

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

  // Focus the current level whenever the track changes.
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

  const rows: Row[] = useMemo(
    () =>
      listAccounts().map((a) => {
        const d = a.id === account.id ? data : loadData(a.id)
        const exp = d?.exp ?? 0
        return { id: a.id, name: d?.profile.displayName || a.username, level: stats(exp).level, exp, you: a.id === account.id }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [board, data.exp],
  )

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
    if (!inStage.length) return toast(`No levels in the ${STAGE_NAMES[stage]} yet`)
    const target = inStage.find((l) => statusOf(l.id) === 'available') ?? inStage[inStage.length - 1]
    setSelectedId(target.id)
    focusOn(target.id, true)
  }
  const start = (id: number) => {
    if (statusOf(id) !== 'available') return
    const doneToday = journeyTasksDoneToday(data)
    if (doneToday >= DAILY_JOURNEY_TASK_LIMIT) {
      toast(`Daily limit reached: you can complete up to ${DAILY_JOURNEY_TASK_LIMIT} journey tasks per day (quests/timer don't count).`)
      return
    }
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

  const submit = async (id: number, files: File[]) => {
    if (!track) return
    if (journeyTasksDoneToday(data) >= DAILY_JOURNEY_TASK_LIMIT) {
      toast(`Daily limit reached: you can complete up to ${DAILY_JOURNEY_TASK_LIMIT} journey tasks per day (quests/timer don't count).`)
      return
    }
    const metas = await toFileMetas(files)
    const final = id === track.levels.length
    const amount = final ? FINAL_EXP : LEVEL_EXP
    const lvl = track.levels[id - 1]
    withClouds(
      () => {
        update((d) => {
          const t = d.tracks.find((x) => x.id === track.id)!
          const l = t.levels[id - 1]
          l.done = true
          l.completedAt = new Date().toISOString()
          l.files = metas
          grantExp(d, amount, `${final ? 'Final stage' : 'Level'}: ${lvl.title}`)
          log(d, `${final ? 'Conquered the final stage' : `Completed Level ${id}`} “${lvl.title}” (+${amount} EXP)`, 'journey')
        })
        setView('map')
        setActiveId(null)
        setSelectedId(id)
        focusOn(id, false)
      },
      () => data.settings.expPopups && setClaimFx({ id, key: Date.now() }),
    )
  }

  if (!track) {
    return (
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#2c4a2e]">
        <img alt="" className="pixelated absolute inset-0 size-full object-cover opacity-60" src="/assets/84d8a.png" />
        <div className="anim-card-pop relative mx-4 flex max-w-[460px] flex-col items-center gap-3 rounded-[12px] border-3 border-[#5e422a] bg-[#fff3d1] px-7 py-8 text-center shadow-[0_10px_0_#5e422a]">
          <p className="font-zilla text-[26px] text-[#454545]">NO JOURNEY YET</p>
          <p className="font-inter-medium text-[15px] text-[#4a4338]">Create a track from your subject and study materials. Every subject gets its own leveled path from the forest to the castle.</p>
          <button type="button" onClick={() => setCompanion(true)} className="font-zilla mt-2 h-[48px] cursor-pointer rounded-[12px] border-3 border-[#5e422a] bg-[#286947] px-6 text-[21px] text-white shadow-[0_5px_0_#5e422a] transition-[transform,box-shadow] hover:-translate-y-0.5 active:translate-y-1 active:shadow-[0_1px_0_#5e422a]">
            Create My Track
          </button>
        </div>
        {companion && <CompanionModal onClose={() => setCompanion(false)} onCreated={() => setPanel('files')} />}
      </div>
    )
  }

  const active = levels.find((l) => l.id === activeId) ?? null

  return (
    <main className="relative min-h-0 flex-1">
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
      <div className="absolute left-3 top-3 z-40 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-2 rounded-[12px] border-3 border-[#5e422a] bg-[#fff3d1]/95 p-2 shadow-[0_5px_0_#5e422a] sm:left-5 sm:top-5">
        <TrackPicker tracks={data.tracks} subjects={data.subjects} value={track.id} onChange={switchTrack} />
        <span className="font-inter-semibold hidden px-1 text-[12px] text-[#84561b] sm:inline">{mapVariant(track.mapIndex).name}</span>
        <Btn v={panel === 'levels' ? 'chipOn' : 'chip'} onClick={() => setPanel(panel === 'levels' ? null : 'levels')}>
          Levels
        </Btn>
        <Btn v={panel === 'files' ? 'chipOn' : 'chip'} onClick={() => setPanel(panel === 'files' ? null : 'files')}>
          Study files
        </Btn>
        <Btn v={panel === 'badges' ? 'chipOn' : 'chip'} onClick={() => setPanel(panel === 'badges' ? null : 'badges')}>
          Badges
        </Btn>
        <Btn v="primary" onClick={() => setCompanion(true)} aria-label="New track">
          +
        </Btn>
      </div>

      {panel && <JourneyPanel tab={panel} track={track} onClose={() => setPanel(null)} />}
      {view === 'upload' && active && <UploadPage level={active} onBack={back} onSubmit={(f) => submit(active.id, f)} />}
      <Leaderboard open={board} rows={rows} onClose={() => setBoard(false)} />
      {companion && <CompanionModal onClose={() => setCompanion(false)} onCreated={() => setPanel('files')} />}
    </main>
  )
}

function FileRow({ f, onRemove }: { f: FileMeta; onRemove?: () => void }) {
  const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
  return (
    <li className="flex items-center gap-3 rounded-[10px] border-2 border-[#5e422a]/40 bg-white px-3 py-2">
      <span className="font-inter-bold flex h-8 w-11 shrink-0 items-center justify-center rounded-[6px] bg-[#2c293e] text-[10px] text-[#ffcd52]">{ext}</span>
      <div className="min-w-0 flex-1">
        {f.dataUrl || f.stored ? (
          <button type="button" onClick={() => openFile(f).then((ok) => ok === false && alert('This file is no longer available on this device.'))} className="font-inter-semibold block w-full cursor-pointer truncate text-left text-[14px] text-[#286947] underline underline-offset-2">
            {f.name}
          </button>
        ) : (
          <p className="font-inter-semibold truncate text-[14px] text-[#2c293e]">{f.name}</p>
        )}
        <p className="font-inter-medium text-[12px] text-[#7a7064]">
          {formatSize(f.size)}
          {!f.dataUrl && !f.stored && ' · name only'}
        </p>
      </div>
      {onRemove && (
        <button type="button" aria-label={`Remove ${f.name}`} onClick={onRemove} className="cursor-pointer px-1 text-[18px] text-[#5e422a]">
          ×
        </button>
      )}
    </li>
  )
}

function JourneyPanel({ tab, track, onClose }: { tab: 'levels' | 'files' | 'badges'; track: Track; onClose: () => void }) {
  const { data, update, toast } = useUser()
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState({ title: '', task: '' })
  const [uploading, setUploading] = useState(0)
  const mut = (fn: (t: Track) => void) => update((d) => fn(d.tracks.find((t) => t.id === track.id)!))
  const addFiles = async (picked: File[]) => {
    if (!picked.length) return
    setUploading(picked.length)
    try {
      const metas = await toFileMetas(picked)
      mut((t) => void t.materials.push(...metas))
      toast(`${metas.length} study material${metas.length > 1 ? 's' : ''} added`)
    } catch {
      toast('Could not add those files — please try again.')
    } finally {
      setUploading(0)
    }
  }
  const stages: Stage[] = ['forest', 'ocean', 'desert', 'castle']
  const lv = trackToLevels(track)
  const earned = achievements(data).filter((a) => a.earned)

  return (
    <aside className="anim-page-in absolute bottom-3 left-3 top-[calc(76px+12px)] z-30 flex w-[min(380px,calc(100%-24px))] flex-col overflow-hidden rounded-[12px] border-3 border-[#5e422a] bg-[#fff3d1] shadow-[0_8px_0_#5e422a] sm:left-5 sm:top-[96px]">
      <div className="flex items-center justify-between border-b-3 border-dashed border-[#5e422a]/40 px-4 py-3">
        <h2 className="font-zilla text-[22px] text-[#454545]">{tab === 'levels' ? 'EDIT LEVELS' : tab === 'files' ? 'STUDY FILES' : 'OTHER BADGES'}</h2>
        <button type="button" aria-label="Close panel" onClick={onClose} className="cursor-pointer text-[22px] text-[#5e422a]">
          ×
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4">
        <div className="mb-4 rounded-xl border border-[#e3cfa9] bg-white/80 p-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#84561b]">Track topic</p>
          <Input aria-label="Track topic title" value={track.topic || track.title} onChange={(e) => { const v = e.target.value; mut((t) => { t.topic = v; t.title = v }) }} placeholder="Track topic title" className="mt-2" />
          <p className="mt-1.5 text-[11.5px] text-[#7a6d5d]">You can edit the track title/topic here.</p>
        </div>
        {tab === 'levels' && (
          <ol className="flex flex-col gap-2">
            {track.levels.map((l, i) => {
              const final = i === track.levels.length - 1
              return (
                <li key={l.id} className={`rounded-[10px] border-2 bg-white/80 p-3 ${l.done ? 'border-[#286947]/60' : 'border-[#5e422a]/40'}`}>
                  {editing === l.id ? (
                    <div className="flex flex-col gap-2">
                      <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Level title" />
                      <Input value={draft.task} onChange={(e) => setDraft({ ...draft, task: e.target.value })} aria-label="Level task" />
                      <div className="flex justify-end gap-2">
                        <Btn v="ghost" onClick={() => setEditing(null)}>
                          Cancel
                        </Btn>
                        <Btn
                          disabled={!draft.title.trim()}
                          onClick={() => {
                            mut((t) => Object.assign(t.levels[i], { title: draft.title.trim(), task: draft.task.trim() }))
                            setEditing(null)
                          }}
                        >
                          Save
                        </Btn>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <span className="font-zilla w-7 shrink-0 text-[18px] text-[#5e422a]">{final ? '★' : i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-inter-semibold text-[14px] text-[#2c293e]">{l.title}</p>
                        <p className="font-inter-medium text-[12px] text-[#7a7064]">
                          {STAGE_NAMES[lv[i].stage]} · +{final ? FINAL_EXP : LEVEL_EXP} EXP{l.done ? ' · Completed' : ''}
                        </p>
                      </div>
                      <button type="button" onClick={() => (setEditing(l.id), setDraft({ title: l.title, task: l.task }))} className="font-inter-semibold cursor-pointer text-[12px] text-[#84561b] underline">
                        Edit
                      </button>
                      {!final && track.levels.length > 2 && (
                        <button type="button" onClick={() => confirmDelete(`level “${l.title}”`) && mut((t) => void t.levels.splice(i, 1))} className="font-inter-semibold cursor-pointer text-[12px] text-[#a8452f] underline">
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
            <Btn
              v="dark"
              className="mt-1"
              disabled={track.levels.length >= MAX_LEVELS}
              onClick={() => {
                const id = uid()
                mut((t) => void t.levels.splice(t.levels.length - 1, 0, { id, title: `New level ${t.levels.length}`, task: 'Describe what to do in this level', done: false, files: [] }))
                setEditing(id)
                setDraft({ title: `New level ${track.levels.length}`, task: 'Describe what to do in this level' })
              }}
            >
              + Add level {track.levels.length >= MAX_LEVELS ? '(map full)' : ''}
            </Btn>
          </ol>
        )}

        {tab === 'files' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="font-inter-bold text-[14px] text-[#2c293e]">Study materials</p>
                <label className={`font-inter-semibold rounded-[8px] border border-[#b68028] bg-[#ffb545] px-3 py-1.5 text-[12px] text-[#2c293e] ${uploading ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}>
                  {uploading ? 'Uploading…' : '+ Add files'}
                  <input
                    type="file"
                    multiple
                    disabled={!!uploading}
                    className="hidden"
                    onChange={(e) => {
                      addFiles(Array.from(e.target.files ?? [])) // copy before clearing the input
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
              {track.materials.length ? (
                <ul className="flex flex-col gap-1.5">
                  {track.materials.map((f) => (
                    <FileRow key={f.id} f={f} onRemove={() => (mut((t) => void (t.materials = t.materials.filter((x) => x.id !== f.id))), deleteFileBlob(f.id))} />
                  ))}
                </ul>
              ) : (
                <p className="font-inter-medium text-[13px] text-[#7a7064]">No study materials yet. Add notes, slides or readings.</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-inter-bold text-[14px] text-[#2c293e]">Level submissions</p>
              {track.levels.some((l) => l.files.length) ? (
                track.levels
                  .filter((l) => l.files.length)
                  .map((l) => (
                    <div key={l.id} className="flex flex-col gap-1.5">
                      <p className="font-inter-semibold text-[12px] text-[#84561b]">{l.title}</p>
                      <ul className="flex flex-col gap-1.5">
                        {l.files.map((f) => (
                          <FileRow key={f.id} f={f} />
                        ))}
                      </ul>
                    </div>
                  ))
              ) : (
                <p className="font-inter-medium text-[13px] text-[#7a7064]">Complete a level to see your uploads here.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'badges' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2">
              {stages.map((s) => {
                const inStage = lv.filter((l) => l.stage === s)
                const done = inStage.length > 0 && inStage.every((l) => track.levels[l.id - 1].done)
                return (
                  <div key={s} className={`flex flex-col items-center gap-1 rounded-[10px] border-2 p-3 text-center ${done ? 'border-[#286947] bg-[#e3f3dc]' : 'border-[#5e422a]/30 bg-white/60'}`}>
                    <img alt="" className="pixelated size-[54px]" style={{ filter: done ? undefined : 'grayscale(1) opacity(0.5)' }} src={inStage[0]?.colorIcon ?? '/assets/c615a.png'} />
                    <p className="font-zilla text-[16px] text-[#454545]">{STAGE_NAMES[s]} cleared</p>
                    <p className="font-inter-medium text-[11px] text-[#7a7064]">{inStage.length ? `${inStage.filter((l) => track.levels[l.id - 1].done).length}/${inStage.length} levels` : 'No levels'}</p>
                  </div>
                )
              })}
            </div>
            <div>
              <p className="font-inter-bold mb-2 text-[14px] text-[#2c293e]">Achievements earned</p>
              {earned.length ? (
                <div className="flex flex-wrap gap-2">
                  {earned.map((a) => (
                    <span key={a.id} title={a.desc} className="flex items-center gap-1.5 rounded-full border-2 border-[#5e422a]/40 bg-white px-2 py-1">
                      <img alt="" className="pixelated size-6" src={a.icon} />
                      <span className="font-inter-semibold text-[12px] text-[#2c293e]">{a.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="font-inter-medium text-[13px] text-[#7a7064]">Complete levels to earn badges.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
