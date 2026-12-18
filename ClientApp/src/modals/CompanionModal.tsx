import { useRef, useState } from 'react'
import { Btn, Dialog, Input, Label, Select } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { formatSize, toFileMetas } from '../lib/files'
import { DEFAULT_LEVELS, generateTrack, MAX_LEVELS } from '../lib/game'
import { newSubject } from '../lib/subjects'

const NEW = '__new__'
const MIN_LEVELS = 2
const PRESETS = [5, 7, 9, MAX_LEVELS]

function Step({ n, label, on }: { n: string; label: string; on: boolean }) {
  return (
    <div className={`d-flex flex-fill align-items-center gap-2 rounded-2 border px-3 py-2 ${on ? 'bg-primary-subtle border-primary' : 'bg-body-tertiary text-body-tertiary'}`}>
      <span className={`icon-tile icon-tile-xs rounded-circle small fw-bold ${on ? 'bg-dark text-white' : 'bg-body-secondary'}`}>
        {n}
      </span>
      <span className="fw-semibold">{label}</span>
      {on && <span className="ms-auto fw-bold text-success">✓</span>}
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
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const selectedSubject = data.subjects.find((s) => s.id === subjectId)
  const resolvedSubjectName = subjectId === NEW ? newName.trim() : selectedSubject?.name ?? ''
  const subjectReady = resolvedSubjectName.length > 0 && topic.trim().length > 0
  const materialsReady = files.length > 0
  const customN = Number(customText)
  const levels =
    custom && !(customText.trim() && Number.isInteger(customN) && customN >= MIN_LEVELS && customN <= MAX_LEVELS)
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
        files,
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
      footer={
        <>
          <p className="small text-body-secondary">{existing ? 'This replaces the active journey for this subject.' : 'One active journey per subject.'}</p>
          <div className="d-flex gap-2">
            <Btn v="ghost" onClick={onClose}>
              Cancel
            </Btn>
            <Btn disabled={!subjectReady || busy} onClick={create}>
              {busy ? 'Building…' : existing ? 'Replace My Track' : 'Create My Track'}
            </Btn>
          </div>
        </>
      }
    >
      <div className="d-flex flex-column flex-sm-row gap-2">
        <Step n="01" label="Subject & Topic" on={subjectReady} />
        <Step n="02" label="Study Materials" on={materialsReady} />
      </div>

      <div>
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
            className="mt-2"
            placeholder="Subject name, e.g. Linear Algebra"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        )}
      </div>

      <div>
        <Label>Topic</Label>
        <Input
          placeholder="e.g. Eigenvalues and eigenvectors, or C# Loops"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
      </div>

      <div>
        <Label aside={`${levels} levels`}>Track length</Label>
        <div className="d-flex flex-wrap gap-2">
          {PRESETS.map((n) => (
            <Btn key={n} v={!custom && count === n ? 'chipOn' : 'chip'} size="sm" onClick={() => (setCustom(false), setCount(n))}>
              {n} levels
            </Btn>
          ))}
          <Btn v={custom ? 'chipOn' : 'chip'} size="sm" onClick={() => (setCustom(true), setCustomText(String(count)))}>
            Custom
          </Btn>
        </div>
        {custom && (
          <div className="d-flex align-items-center gap-2 mt-2">
            <Input
              autoFocus
              type="number"
              inputMode="numeric"
              min={MIN_LEVELS}
              max={MAX_LEVELS}
              aria-label="Custom number of levels"
              className="w-25"
              value={customText}
              onChange={(e) => {
                setCustomText(e.target.value)
                const n = Number(e.target.value)
                setCount(Number.isInteger(n) && n >= MIN_LEVELS && n <= MAX_LEVELS ? n : DEFAULT_LEVELS)
              }}
              onBlur={() => setCustomText(String(levels))}
            />
            <span className="small text-body-secondary">
              levels ({MIN_LEVELS}–{MAX_LEVELS}, including final castle check)
            </span>
          </div>
        )}
      </div>

      <div>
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
          className={`dropzone ${over ? 'dropzone-over' : ''}`}
        >
          <p className="fw-semibold">Drop notes, slides, PDFs, or syllabus</p>
          <p className="small fw-medium text-primary-emphasis text-decoration-underline">or browse files</p>
          <input ref={input} type="file" multiple className="d-none" onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        </div>

        {files.length > 0 && (
          <ul className="list-unstyled vstack gap-2 mt-2 overflow-auto" style={{ maxHeight: 130 }}>
            {files.map((f, i) => (
              <li key={f.name + f.size} className="d-flex align-items-center gap-2 rounded-2 border bg-body-tertiary px-3 py-2">
                <span className="flex-grow-1 fw-semibold text-truncate">{f.name}</span>
                <span className="small text-nowrap text-body-secondary">{formatSize(f.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  className="btn-close"
                />
              </li>
            ))}
          </ul>
        )}
        <p className="form-text">
          Note: Attached files are not automatically checked — please make sure they relate to this lesson.
        </p>
      </div>
    </Dialog>
  )
}
