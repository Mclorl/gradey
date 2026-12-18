import { useRef, useState } from 'react'
import { Btn, Dialog, Input, Label, Select } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { formatSize, toFileMetas } from '../lib/files'
import { DEFAULT_LEVELS, generateTrack, MAX_LEVELS, MAX_TRACK_LEVELS } from '../lib/game'
import { newSubject } from '../lib/subjects'

const NEW = '__new__'
const MIN_LEVELS = 2
const PRESETS = [5, 7, 9, MAX_LEVELS]

function Step({ n, label, on }: { n: string; label: string; on: boolean }) {
  return (
    <div
      className={`flex flex-1 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors duration-200 ${
        on ? 'border-[#c48b2d] bg-[#ffdf94] text-[#2c293e]' : 'border-[#e3cfa9] bg-[#fffdf7] text-[#8a7960]'
      }`}
    >
      <span
        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
          on ? 'bg-[#2c293e] text-[#ffd470]' : 'bg-[#f4e8cd] text-[#8a7960]'
        }`}
      >
        {n}
      </span>
      <span className="text-[13.5px] font-semibold">{label}</span>
      {on && <span className="ml-auto text-[14px] font-bold text-[#286947]">✓</span>}
    </div>
  )
}

export default function CompanionModal({
  onClose,
  onCreated,
  presetSubjectId,
}: {
  onClose: () => void
  onCreated?: (trackId: string) => void
  presetSubjectId?: string
}) {
  const { data, update, toast } = useUser()
  const [subjectId, setSubjectId] = useState(presetSubjectId ?? data.subjects[0]?.id ?? NEW)
  const [newName, setNewName] = useState('')
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(DEFAULT_LEVELS)
  const [custom, setCustom] = useState(false)
  const [customText, setCustomText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [labels, setLabels] = useState<Record<string, string>>({})
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const fileKey = (f: File) => `${f.name}:${f.size}`

  const selectedSubject = data.subjects.find((s) => s.id === subjectId)
  const resolvedSubjectName = subjectId === NEW ? newName.trim() : selectedSubject?.name ?? ''
  const subjectReady = resolvedSubjectName.length > 0 && topic.trim().length > 0
  const materialsReady = files.length > 0
  const customN = Number(customText)
  const levels =
    custom && !(customText.trim() && Number.isInteger(customN) && customN >= MIN_LEVELS && customN <= MAX_TRACK_LEVELS)
      ? DEFAULT_LEVELS
      : count
  const existing = data.tracks.find((t) => t.subjectId === subjectId)

  const add = (l: FileList | null) => {
    const picked = Array.from(l ?? [])
    if (picked.length) {
      setFiles((p) => [...p, ...picked.filter((f) => !p.some((x) => x.name === f.name && x.size === f.size))])
    }
  }

  const create = async () => {
    setBusy(true)
    const metas = await toFileMetas(files)
    metas.forEach((m, i) => {
      const label = labels[fileKey(files[i])]?.trim()
      if (label) m.label = label
    })
    let createdId = ''
    update((d) => {
      let subject = d.subjects.find((s) => s.id === subjectId)
      if (!subject) {
        subject = newSubject(newName, '', d.settings)
        d.subjects.push(subject)
        log(d, `Added subject ${subject.name}`, 'subject')
      }
      const track = generateTrack(
        subject,
        topic,
        files.map((f) => ({ name: f.name, label: labels[fileKey(f)] })),
        levels,
        d.tracks.filter((t) => t.subjectId !== subject!.id).map((t) => t.mapIndex),
      )
      track.materials = metas
      d.tracks = d.tracks.filter((t) => t.subjectId !== subject!.id)
      d.tracks.push(track)
      d.activeTrackId = track.id
      createdId = track.id
      log(d, `Created a Gradey Journey for ${subject.name}: ${track.topic}`, 'journey')
      if (d.tracks.length === 1) grantExp(d, 1, 'First journey created')
    })
    setBusy(false)
    toast('Your new Gradey Journey is ready!')
    onClose()
    onCreated?.(createdId)
  }

  return (
    <Dialog
      eyebrow="AI STUDY COMPANION"
      title="Create learning track"
      onClose={onClose}
      width={620}
      description="Choose a subject and topic, then optionally attach reference notes or slides to build your step-by-step study track."
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Step n="01" label="Subject & Topic" on={subjectReady} />
        <Step n="02" label="Study Materials" on={materialsReady} />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>Subject</Label>
          <Select
            ariaLabel="Subject"
            value={subjectId}
            onChange={(v) => setSubjectId(v)}
            options={[
              ...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name })),
              { value: NEW, label: '+ New subject…' },
            ]}
          />
          {subjectId === NEW && (
            <Input
              autoFocus
              placeholder="Subject name, e.g. Linear Algebra"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Topic</Label>
          <Input
            placeholder="e.g. Eigenvalues and eigenvectors, or C# Loops"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label aside={`${levels} levels`}>Track length</Label>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((n) => (
              <Btn key={n} v={!custom && count === n ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => (setCustom(false), setCount(n))}>
                {n} levels
              </Btn>
            ))}
            <Btn v={custom ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => (setCustom(true), setCustomText(String(count)))}>
              Custom
            </Btn>
          </div>
          {custom && (
            <div className="flex items-center gap-2 pt-1">
              <Input
                autoFocus
                type="number"
                inputMode="numeric"
                min={MIN_LEVELS}
                max={MAX_TRACK_LEVELS}
                aria-label="Custom number of levels"
                className="max-w-[110px]"
                value={customText}
                onChange={(e) => {
                  setCustomText(e.target.value)
                  const n = Number(e.target.value)
                  setCount(Number.isInteger(n) && n >= MIN_LEVELS && n <= MAX_TRACK_LEVELS ? n : DEFAULT_LEVELS)
                }}
                onBlur={() => setCustomText(String(levels))}
              />
              <span className="text-[12px] text-[#6b5c47]">
                levels ({MIN_LEVELS}–{MAX_TRACK_LEVELS}, including final castle check)
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label aside={files.length ? `${files.length} file${files.length > 1 ? 's' : ''}` : 'Optional'}>
            Reference study materials
          </Label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => (e.preventDefault(), setOver(true))}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => (e.preventDefault(), setOver(false), add(e.dataTransfer.files))}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
              over ? 'border-[#286947] bg-[#eaf5e6]' : 'border-[#cbb58a] bg-white/75 hover:bg-white'
            }`}
          >
            <span className="text-[14.5px] font-semibold text-[#2c293e]">Drop notes, slides, PDFs, or syllabus</span>
            <span className="text-[13px] font-medium text-[#84561b] underline underline-offset-3">or browse files</span>
            <input ref={input} type="file" multiple className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
          </div>

          {files.length > 0 && (
            <div className="flex flex-col gap-2">
              <ul className="flex max-h-[120px] flex-col gap-1.5 overflow-auto">
                {files.map((f, i) => (
                  <li key={fileKey(f)} className="flex flex-col gap-1.5 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#2c293e]">{f.name}</span>
                      <span className="text-[12px] text-[#6b5c47]">{formatSize(f.size)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${f.name}`}
                        onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                        className="cursor-pointer px-1 text-[#84561b] hover:text-[#b8432e]"
                      >
                        ×
                      </button>
                    </div>
                    <Input
                      aria-label={`File display name for ${f.name}`}
                      placeholder="File display name (optional) — used for milestone titles"
                      maxLength={80}
                      value={labels[fileKey(f)] ?? ''}
                      onChange={(e) => setLabels((p) => ({ ...p, [fileKey(f)]: e.target.value }))}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-[12px] text-[#7a6443]">
            Note: Attached files are not automatically checked — please make sure they relate to this lesson.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-[12px] text-[#6b5c47]">{existing ? 'This replaces the active journey for this subject.' : 'One active journey per subject.'}</p>
        <div className="flex gap-2">
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn disabled={!subjectReady || busy} onClick={create}>
            {busy ? 'Building…' : existing ? 'Replace My Track' : 'Create My Track'}
          </Btn>
        </div>
      </div>
    </Dialog>
  )
}
