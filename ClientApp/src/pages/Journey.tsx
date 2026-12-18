import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import JourneyMap, { mapVariant, type FocusRequest } from '../components/JourneyMap'
import Leaderboard, { type Row } from '../components/Leaderboard'
import UploadPage, { type SubmissionPayload } from '../components/UploadPage'
import { Btn, Input, Select } from '../components/ui'
import { STAGE_NAMES, type LevelStatus, type Stage } from '../data/levels'
import { grantExp, log, useUser } from '../lib/AppContext'
import { listAccounts, loadData, uid } from '../lib/db'
import { deleteFileBlob, formatSize, openFile, toFileMetas } from '../lib/files'
import {
  achievements,
  confirmDelete,
  FINAL_EXP,
  JOURNEY_DAILY_XP_TASK_LIMIT,
  LEVEL_EXP,
  MAX_TRACK_LEVELS,
  renameTrack,
  stats,
  trackToLevels,
  journeyXpForCompletion,
} from '../lib/game'
import type { FileMeta, Track } from '../lib/types'
import CompanionModal from '../modals/CompanionModal'

type WithClouds = (mid: () => void, after?: () => void) => void

export default function Journey({ withClouds }: { withClouds: WithClouds }) {
  const { data, update, account, toast } = useUser()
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

  const rows: Row[] = useMemo(
    () =>
      listAccounts().map((a) => {
        const d = a.id === account.id ? data : loadData(a.id)
        const exp = d?.exp ?? 0
        return {
          id: a.id,
          name: d?.profile.displayName || a.username,
          level: stats(exp).level,
          exp,
          you: a.id === account.id,
        }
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
      const baseAmount = final ? FINAL_EXP : LEVEL_EXP
      const lvl = track.levels[id - 1]
      let awardedXp = 0
      withClouds(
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
            // Milestones always continue; XP stops after 11 completed tasks today.
            awardedXp = journeyXpForCompletion(d, baseAmount)
            if (awardedXp > 0) grantExp(d, awardedXp, `${final ? 'Final stage' : 'Level'}: ${lvl.title}`)
            log(
              d,
              `${final ? 'Conquered final stage' : `Completed Level ${id}`} “${lvl.title}”${awardedXp > 0 ? ` (+${awardedXp} EXP)` : ' — daily XP limit reached'}`,
              'journey',
            )
          })
          if (awardedXp === 0) {
            toast(`Milestone complete! You have reached the daily limit of ${JOURNEY_DAILY_XP_TASK_LIMIT} XP-earning tasks.`)
          }
          setView('map')
          setActiveId(null)
          setSelectedId(id)
          focusOn(id, false)
          submittingRef.current = false
        },
        () => data.settings.expPopups && setClaimFx({ id, key: Date.now() }),
      )
    } catch {
      submittingRef.current = false
      toast('Could not save your submission — please try again.')
    }
  }

  if (!track) {
    return (
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#2c4a2e]">
        <img alt="" className="pixelated absolute inset-0 size-full object-cover opacity-55" src="/assets/84d8a.png" />
        <div className="anim-card-pop relative mx-4 flex max-w-[460px] flex-col items-center gap-3 rounded-2xl border-[3px] border-[#5e422a] bg-[#fff4d6] px-8 py-8 text-center shadow-[0_12px_0_#5e422a]">
          <p className="font-zilla text-[26px] text-[#3d3328]">NO JOURNEY YET</p>
          <p className="text-[14.5px] leading-relaxed text-[#524636]">
            Create a study track from your subject, topic, and lesson materials. Every subject gets its own leveled learning path.
          </p>
          <Btn v="emerald" className="mt-2 h-11 px-6 text-[15px]" onClick={() => setCompanion(true)}>
            Create My Track
          </Btn>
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
      <div className="absolute left-3 top-3 z-30 flex max-w-[calc(100%-24px)] flex-wrap items-center gap-2 rounded-2xl border-2 border-[#5e422a] bg-[#fff4d6]/95 p-2 shadow-[0_5px_0_#5e422a] backdrop-blur-xs sm:left-5 sm:top-5">
        <Select
          ariaLabel="Switch track"
          value={track.id}
          onChange={switchTrack}
          className="max-w-[220px] !py-1.5 !text-[13.5px]"
          options={data.tracks.map((t) => {
            const s = data.subjects.find((x) => x.id === t.subjectId)
            return { value: t.id, label: s ? (s.code ? `${s.code} · ${s.name}` : s.name) : t.title }
          })}
        />
        <span className="hidden px-1.5 text-[12px] font-semibold text-[#84561b] sm:inline">
          {mapVariant(track.mapIndex).name}
        </span>
        <Btn v={panel === 'levels' ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setPanel(panel === 'levels' ? null : 'levels')}>
          Levels
        </Btn>
        <Btn v={panel === 'files' ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setPanel(panel === 'files' ? null : 'files')}>
          Study files
        </Btn>
        <Btn v={panel === 'badges' ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setPanel(panel === 'badges' ? null : 'badges')}>
          Badges
        </Btn>
        <Btn v="primary" className="!px-3 !py-1.5" onClick={() => setCompanion(true)} aria-label="New track" title="New track">
          +
        </Btn>
      </div>

      {panel && <JourneyPanel tab={panel} track={track} onClose={() => setPanel(null)} />}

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

      <Leaderboard open={board} rows={rows} onClose={() => setBoard(false)} />
      {companion && <CompanionModal onClose={() => setCompanion(false)} onCreated={() => setPanel('files')} />}
    </main>
  )
}

function FileRow({ f, onRemove }: { f: FileMeta; onRemove?: () => void }) {
  const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
  return (
    <li className="flex items-center gap-3 rounded-xl border border-[#e3cfa9] bg-white px-3 py-2">
      <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2c293e] text-[10px] font-bold text-[#ffd470]">
        {ext}
      </span>
      <div className="min-w-0 flex-1">
        {f.dataUrl || f.stored ? (
          <button
            type="button"
            onClick={() => openFile(f).then((ok) => ok === false && alert('This file is no longer available on this device.'))}
            className="block w-full cursor-pointer truncate text-left text-[13.5px] font-semibold text-[#286947] underline underline-offset-2"
          >
            {f.name}
          </button>
        ) : (
          <p className="truncate text-[13.5px] font-semibold text-[#2c293e]">{f.name}</p>
        )}
        <p className="text-[11.5px] text-[#7a6d5d]">
          {formatSize(f.size)}
          {!f.dataUrl && !f.stored && ' · name only'}
        </p>
      </div>
      {onRemove && (
        <button type="button" aria-label={`Remove ${f.name}`} onClick={onRemove} className="cursor-pointer px-1 text-lg text-[#6b5c47] hover:text-[#b8432e]">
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
  const [editingTrack, setEditingTrack] = useState(false)
  const [trackDraft, setTrackDraft] = useState({ title: track.title, topic: track.topic })
  const [uploading, setUploading] = useState(0)

  const mut = (fn: (t: Track) => void) =>
    update((d) => {
      const found = d.tracks.find((t) => t.id === track.id)
      if (found) fn(found)
    })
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
    <aside className="anim-page-in absolute bottom-3 left-3 top-[78px] z-30 flex w-[min(390px,calc(100%-24px))] flex-col overflow-hidden rounded-2xl border-2 border-[#5e422a] bg-[#fff4d6] shadow-[0_10px_28px_rgba(44,41,62,0.3)] sm:left-5 sm:top-[84px]">
      <div className="flex items-center justify-between border-b-2 border-dashed border-[#5e422a]/35 px-4 py-3">
        <h2 className="font-zilla text-[20px] text-[#3d3328]">
          {tab === 'levels' ? 'EDIT LEVELS' : tab === 'files' ? 'STUDY & SUBMITTED FILES' : 'STAGE BADGES'}
        </h2>
        <button type="button" aria-label="Close panel" onClick={onClose} className="cursor-pointer px-1 text-xl font-bold text-[#5e422a]">
          ×
        </button>
      </div>

      <div className="gradey-scroll flex-1 overflow-auto p-4">
        {tab === 'levels' && (
          <ol className="flex flex-col gap-2">
            <li className="rounded-xl border border-[#e3cfa9] bg-[#fffaf0] p-3">
              {editingTrack ? (
                <div className="flex flex-col gap-2">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[#84561b]">Track name</p>
                  <Input
                    value={trackDraft.title}
                    onChange={(e) => setTrackDraft({ ...trackDraft, title: e.target.value })}
                    aria-label="Track title"
                    placeholder="Track title"
                  />
                  <Input
                    value={trackDraft.topic}
                    onChange={(e) => setTrackDraft({ ...trackDraft, topic: e.target.value })}
                    aria-label="Track topic"
                    placeholder="Track topic"
                  />
                  <p className="text-[11.5px] text-[#7a6d5d]">Milestone titles that use the old topic are updated automatically.</p>
                  <div className="flex justify-end gap-2">
                    <Btn v="ghost" className="!py-1 !text-[12.5px]" onClick={() => setEditingTrack(false)}>
                      Cancel
                    </Btn>
                    <Btn
                      className="!py-1 !text-[12.5px]"
                      disabled={!trackDraft.title.trim() || !trackDraft.topic.trim()}
                      onClick={() => {
                        mut((t) => renameTrack(t, trackDraft.topic, trackDraft.title))
                        setEditingTrack(false)
                        toast('Track name and milestones updated')
                      }}
                    >
                      Save track
                    </Btn>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-[#2c293e]">{track.title}</p>
                    <p className="truncate text-[11.5px] text-[#7a6d5d]">Topic: {track.topic}</p>
                  </div>
                  <button
                    type="button"
                    className="cursor-pointer text-[12px] font-semibold text-[#84561b] underline"
                    onClick={() => {
                      setTrackDraft({ title: track.title, topic: track.topic })
                      setEditingTrack(true)
                    }}
                  >
                    Edit track
                  </button>
                </div>
              )}
            </li>
            {track.levels.map((l, i) => {
              const final = i === track.levels.length - 1
              return (
                <li key={l.id} className={`rounded-xl border bg-white/90 p-3 ${l.done ? 'border-[#8bc087]' : 'border-[#e3cfa9]'}`}>
                  {editing === l.id ? (
                    <div className="flex flex-col gap-2">
                      <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Level title" />
                      <Input value={draft.task} onChange={(e) => setDraft({ ...draft, task: e.target.value })} aria-label="Level task" />
                      <div className="flex justify-end gap-2">
                        <Btn v="ghost" className="!py-1 !text-[12.5px]" onClick={() => setEditing(null)}>
                          Cancel
                        </Btn>
                        <Btn
                          className="!py-1 !text-[12.5px]"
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
                    <div className="flex items-start gap-2.5">
                      <span className="font-zilla w-6 shrink-0 text-[18px] text-[#5e422a]">{final ? '★' : i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13.5px] font-semibold text-[#2c293e]">{l.title}</p>
                        <p className="text-[11.5px] text-[#7a6d5d]">
                          {STAGE_NAMES[lv[i].stage]} · +{final ? FINAL_EXP : LEVEL_EXP} EXP
                          {l.done ? ' · Completed' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(l.id)
                          setDraft({ title: l.title, task: l.task })
                        }}
                        className="cursor-pointer text-[12px] font-semibold text-[#84561b] underline"
                      >
                        Edit
                      </button>
                      {!final && track.levels.length > 2 && (
                        <button
                          type="button"
                          onClick={() => confirmDelete(`level “${l.title}”`) && mut((t) => void t.levels.splice(i, 1))}
                          className="cursor-pointer text-[12px] font-semibold text-[#b8432e] underline"
                        >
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
              className="mt-1 !text-[13px]"
              disabled={track.levels.length >= MAX_TRACK_LEVELS}
              onClick={() => {
                const id = uid()
                mut((t) =>
                  void t.levels.splice(t.levels.length - 1, 0, {
                    id,
                    title: `New level ${t.levels.length}`,
                    task: 'Describe what to practice or submit in this level',
                    done: false,
                    files: [],
                  }),
                )
                setEditing(id)
                setDraft({ title: `New level ${track.levels.length}`, task: 'Describe what to practice or submit in this level' })
              }}
            >
              + Add level {track.levels.length >= MAX_TRACK_LEVELS ? '(maximum reached)' : ''}
            </Btn>
          </ol>
        )}

        {tab === 'files' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className="text-[13.5px] font-bold text-[#2c293e]">Reference materials</p>
                <label
                  className={`rounded-lg border border-[#b68028] bg-[#ffb545] px-3 py-1 text-[12px] font-semibold text-[#2c293e] ${
                    uploading ? 'pointer-events-none opacity-60' : 'cursor-pointer hover:bg-[#ffc161]'
                  }`}
                >
                  {uploading ? 'Uploading…' : '+ Add files'}
                  <input
                    type="file"
                    multiple
                    disabled={!!uploading}
                    className="hidden"
                    onChange={(e) => {
                      addFiles(Array.from(e.target.files ?? []))
                      e.target.value = ''
                    }}
                  />
                </label>
              </div>
              {track.materials.length ? (
                <ul className="flex flex-col gap-1.5">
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
                <p className="text-[13px] text-[#7a6d5d]">No study materials yet. Add lesson notes or slides to keep them handy.</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-[13.5px] font-bold text-[#2c293e]">Completed level submissions</p>
              {track.levels.some((l) => l.done) ? (
                track.levels
                  .filter((l) => l.done)
                  .map((l) => (
                    <div key={l.id} className="flex flex-col gap-1.5 rounded-xl border border-[#dfcaa0] bg-[#fffaf0] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[12.5px] font-bold text-[#2c293e]">{l.title}</p>
                        <span className="shrink-0 rounded-full bg-[#e3f3dc] px-2 py-0.5 text-[11px] font-bold text-[#286947]">
                          Completed
                        </span>
                      </div>
                      {l.files.length > 0 && (
                        <ul className="flex flex-col gap-1">
                          {l.files.map((f) => (
                            <FileRow key={f.id} f={f} />
                          ))}
                        </ul>
                      )}
                      {l.sources && l.sources.length > 0 && (
                        <p className="truncate text-[11.5px] text-[#6b5c47]">
                          Sources: {l.sources.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))
              ) : (
                <p className="text-[13px] text-[#7a6d5d]">Complete a level to see your submissions here.</p>
              )}
            </div>
          </div>
        )}

        {tab === 'badges' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2.5">
              {stages.map((s) => {
                const inStage = lv.filter((l) => l.stage === s)
                const done = inStage.length > 0 && inStage.every((l) => track.levels[l.id - 1].done)
                return (
                  <div
                    key={s}
                    className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center ${
                      done ? 'border-[#8bc087] bg-[#e3f3dc]' : 'border-[#e3cfa9] bg-white/75'
                    }`}
                  >
                    <img
                      alt=""
                      className="pixelated size-12"
                      style={{ filter: done ? undefined : 'grayscale(1) opacity(0.5)' }}
                      src={inStage[0]?.colorIcon ?? '/assets/c615a.png'}
                    />
                    <p className="font-zilla text-[16px] text-[#3d3328]">{STAGE_NAMES[s]}</p>
                    <p className="text-[11px] font-medium text-[#7a6d5d]">
                      {inStage.length
                        ? `${inStage.filter((l) => track.levels[l.id - 1].done).length}/${inStage.length} cleared`
                        : 'No levels'}
                    </p>
                  </div>
                )
              })}
            </div>

            <div>
              <p className="mb-2 text-[13.5px] font-bold text-[#2c293e]">Earned badges</p>
              {earned.length ? (
                <div className="flex flex-wrap gap-2">
                  {earned.map((a) => (
                    <span key={a.id} title={a.desc} className="flex items-center gap-1.5 rounded-full border border-[#e3cfa9] bg-white px-2.5 py-1">
                      <img alt="" className="pixelated size-5" src={a.icon} />
                      <span className="text-[12px] font-semibold text-[#2c293e]">{a.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#7a6d5d]">Complete levels to unlock stage badges.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  )
}
