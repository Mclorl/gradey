import { useRef, useState } from 'react'
import { grantExp, log, useUser } from '../lib/AppContext'
import { formatSize, toFileMetas } from '../lib/files'
import { DEFAULT_LEVELS, generateTrack, MAX_LEVELS, MAX_TRACK_LEVELS } from '../lib/game'
import { newSubject } from '../lib/subjects'
import { Btn, Dialog, Input, Label, Select } from '../components/ui'

const NEW = '__new__'
const MIN_LEVELS = 2
const PRESETS = [5, 7, 9, MAX_LEVELS]

function Step({ n, label, on }: { n: string; label: string; on: boolean }) {
  return (
    <div className={`flex flex-1 items-center gap-2.5 rounded-[12px] border px-3 py-2.5 transition-[background-color,border-color,color] duration-300 ${on ? 'border-[#b68028] bg-[#ffb545] text-[#2c293e]' : 'border-[#dcc69d] bg-[#fffcf5] text-[#9c855f]'}`}>
      <span className={`font-inter-bold flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] transition-colors duration-300 ${on ? 'bg-[#2c293e] text-[#ffcd52]' : 'bg-[#f6edd8] text-[#9c855f]'}`}>{n}</span>
      <span className="font-inter-bold text-[14px]">{label}</span>
      {on && <span className="anim-level-pop ml-auto text-[16px]">✓</span>}
    </div>
  )
}

/** AI Study Companion → Upload Files tab. Creates (or replaces) the subject's Gradey Journey. */
export default function CompanionModal({ onClose, onCreated, presetSubjectId }: { onClose: () => void; onCreated?: (trackId: string) => void; presetSubjectId?: string }) {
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

  const subjectReady = (subjectId === NEW ? newName.trim().length > 0 : true) && topic.trim().length > 0
  const materialsReady = files.length > 0
  // No valid custom length typed → fall back to the default track length.
  const customN = Number(customText)
  const levels = custom && !(customText.trim() && Number.isInteger(customN) && customN >= MIN_LEVELS && customN <= MAX_TRACK_LEVELS) ? DEFAULT_LEVELS : count
  const existing = data.tracks.find((t) => t.subjectId === subjectId)
  const add = (l: FileList | null) => {
    // Copy now: FileList is live and empties once the input is reset, before the updater runs.
    const picked = Array.from(l ?? [])
    if (picked.length) setFiles((p) => [...p, ...picked.filter((f) => !p.some((x) => x.name === f.name && x.size === f.size))])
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
      const track = generateTrack(subject, topic, files.map((f) => ({ name: f.name, label: labels[fileKey(f)] })), levels, d.tracks.filter((t) => t.subjectId !== subject!.id).map((t) => t.mapIndex))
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
    <Dialog eyebrow="AI STUDY COMPANION" title="Upload files" onClose={onClose} width={620} description="Tell Gradey what you're studying and add your materials. We'll build a leveled track from them.">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Step n="01" label="Subject" on={subjectReady} />
        <Step n="02" label="Materials" on={materialsReady} />
      </div>

      <div className="flex flex-col gap-[17px]">
        <div className="flex flex-col gap-[7px]">
          <Label>Subject</Label>
          <Select
            value={subjectId}
            onChange={setSubjectId}
            options={[...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name })), { value: NEW, label: '+ New subject…' }]}
          />
          {subjectId === NEW && <Input autoFocus placeholder="Subject name, e.g. Linear Algebra" value={newName} onChange={(e) => setNewName(e.target.value)} />}
        </div>
        <div className="flex flex-col gap-[7px]">
          <Label>Topic</Label>
          <Input placeholder="e.g. Eigenvalues and eigenvectors" value={topic} onChange={(e) => setTopic(e.target.value)} />
        </div>
        <div className="flex flex-col gap-[7px]">
          <Label aside={`${levels} levels`}>Track length</Label>
          <div className="flex flex-wrap gap-[6px]">
            {PRESETS.map((n) => (
              <Btn key={n} v={!custom && count === n ? 'chipOn' : 'chip'} onClick={() => (setCustom(false), setCount(n))}>
                {n} levels
              </Btn>
            ))}
            <Btn v={custom ? 'chipOn' : 'chip'} onClick={() => (setCustom(true), setCustomText(String(count)))}>
              Custom
            </Btn>
          </div>
          {custom && (
            <div className="flex items-center gap-2">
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
              <span className="font-inter-regular text-[12px] text-[#66563c]">
                levels · {MIN_LEVELS}–{MAX_TRACK_LEVELS}, including the final castle level
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-[7px]">
          <Label aside={files.length ? `${files.length} file${files.length > 1 ? 's' : ''}` : undefined}>Study materials</Label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => (e.preventDefault(), setOver(true))}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => (e.preventDefault(), setOver(false), add(e.dataTransfer.files))}
            className={`font-inter-medium flex cursor-pointer flex-col items-center gap-1 rounded-[12px] border-2 border-dashed px-4 py-6 text-center text-[14px] transition-colors ${over ? 'border-[#286947] bg-[#eaf6e4]' : 'border-[#c9b38a] bg-white/70 hover:bg-white'}`}
          >
            <span className="font-inter-bold text-[15px] text-[#2c293e]">Drop notes, slides or readings</span>
            <span className="text-[#84561b] underline underline-offset-4">or browse files</span>
            <input ref={input} type="file" multiple className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
          </div>
          {files.length > 0 && (
            <ul className="flex max-h-[140px] flex-col gap-1.5 overflow-auto">
              {files.map((f, i) => (
                <li key={fileKey(f)} className="flex flex-col gap-1.5 rounded-[9px] border border-[#dcc69d] bg-[#fffcf5] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-inter-semibold min-w-0 flex-1 truncate text-[13px] text-[#2c293e]">{f.name}</span>
                    <span className="font-inter-regular text-[12px] text-[#66563c]">{formatSize(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="cursor-pointer px-1 text-[#84561b]">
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
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-inter-regular text-[12px] text-[#66563c]">{existing ? 'This replaces the current journey for this subject.' : 'One journey per subject.'}</p>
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
