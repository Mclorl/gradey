import { useRef, useState } from 'react'
import FileLabelInput from '../components/FileLabelInput'
import { Btn, Dialog, Input, Label, Select } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { fileKey, formatSize, toFileMetas, type FileLabels } from '../lib/files'
import { DEFAULT_LEVELS, generateTrack, MAX_LEVELS } from '../lib/game'
import { tr, trn } from '../lib/i18n'

const MIN_LEVELS = 2
const PRESETS = [5, 7, 9, 11]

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
  const { data, allData, archive, update, toast, go } = useUser()
  const [subjectId, setSubjectId] = useState(presetSubjectId ?? data.subjects[0]?.id ?? '')
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(DEFAULT_LEVELS)
  const [custom, setCustom] = useState(false)
  const [customText, setCustomText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [labels, setLabels] = useState<FileLabels>({})
  const [over, setOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const subject = data.subjects.find((s) => s.id === subjectId)
  const subjectReady = !!subject && topic.trim().length > 0
  const materialsReady = files.length > 0
  const customN = Number(customText)
  const levels =
    custom && !(customText.trim() && Number.isInteger(customN) && customN >= MIN_LEVELS && customN <= MAX_LEVELS)
      ? DEFAULT_LEVELS
      : count

  const openAddSubject = () => {
    sessionStorage.setItem('gradey:open-add-subject', '1')
    onClose()
    go('manage')
  }

  const add = (l: FileList | null) => {
    const picked = Array.from(l ?? [])
    if (picked.length) {
      setFiles((p) => [...p, ...picked.filter((f) => !p.some((x) => x.name === f.name && x.size === f.size))])
    }
  }

  const create = async () => {
    if (!subject) return
    setBusy(true)
    const metas = await toFileMetas(files, labels)
    let createdId = ''
    update((d) => {
      const track = generateTrack(subject, topic, metas, levels, d.tracks.map((t) => t.mapIndex))
      track.materials = metas
      d.tracks.push(track)
      d.activeTrackId = track.id
      createdId = track.id
      log(d, tr('Created a Gradey Journey for {subject}: {topic}', { subject: subject.name, topic: track.topic }), 'journey')
      if (allData.tracks.length === 0) grantExp(d, 1, tr('First journey created'))
    })
    setBusy(false)
    toast(tr('Your new Gradey Journey is ready!'))
    onClose()
    onCreated?.(createdId)
  }

  return (
    <Dialog
      eyebrow={tr('STUDY COMPANION')}
      title={tr('Create learning track')}
      onClose={onClose}
      width={620}
      description={tr('Choose a subject and topic, then optionally attach reference notes or slides to build your step-by-step study track.')}
      footer={
        <>
          <p className="small text-body-secondary">{tr('A subject can have multiple tracks.')}</p>
          <div className="d-flex gap-2">
            <Btn v="ghost" onClick={onClose}>
              {tr('Cancel')}
            </Btn>
            <Btn disabled={!subjectReady || busy} onClick={create}>
              {busy ? tr('Building…') : tr('Create My Track')}
            </Btn>
          </div>
        </>
      }
    >
      <div className="d-flex flex-column flex-sm-row gap-2">
        <Step n="01" label={tr('Subject & Topic')} on={subjectReady} />
        <Step n="02" label={tr('Study Materials')} on={materialsReady} />
      </div>

      <div>
        <Label>{tr('Subject')}</Label>
        {data.subjects.length === 0 ? (
          <div className="rounded-2 border bg-body-tertiary p-3">
            <p className="fw-semibold">{tr('No subjects yet')}</p>
            <p className="small text-body-secondary">{tr('Add a subject with its name, code, units, and grading formula before creating a track.')}</p>
            {!archive && (
              <Btn size="sm" className="mt-2" onClick={openAddSubject}>
                {tr('+ Add subject')}
              </Btn>
            )}
          </div>
        ) : (
          <div className="d-flex align-items-center gap-2">
            <Select
              ariaLabel={tr('Subject')}
              value={subjectId}
              onChange={setSubjectId}
              options={data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name }))}
            />
            {!archive && (
              <Btn v="ghost" onClick={openAddSubject}>
                {tr('+ Add subject')}
              </Btn>
            )}
          </div>
        )}
      </div>

      <div>
        <Label>{tr('Topic / Track title')}</Label>
        <Input
          placeholder={tr('e.g. Eigenvalues and eigenvectors, or C# Loops')}
          maxLength={120}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        />
      </div>

      <div>
        <Label aside={trn(levels, '{n} level', '{n} levels')}>{tr('Track length')}</Label>
        <div className="d-flex flex-wrap gap-2">
          {PRESETS.map((n) => (
            <Btn key={n} v={!custom && count === n ? 'chipOn' : 'chip'} size="sm" onClick={() => (setCustom(false), setCount(n))}>
              {trn(n, '{n} level', '{n} levels')}
            </Btn>
          ))}
          <Btn v={custom ? 'chipOn' : 'chip'} size="sm" onClick={() => (setCustom(true), setCustomText(String(count)))}>
            {tr('Custom')}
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
              aria-label={tr('Custom number of levels')}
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
              {tr('levels ({min}–{max}, including final castle check)', { min: MIN_LEVELS, max: MAX_LEVELS })}
            </span>
          </div>
        )}
      </div>

      <div>
        <Label aside={files.length ? trn(files.length, '{n} file', '{n} files') : tr('Optional')}>
          {tr('Reference study materials')}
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
          <p className="fw-semibold">{tr('Drop notes, slides, PDFs, or syllabus')}</p>
          <p className="small fw-medium text-primary-emphasis text-decoration-underline">{tr('or browse files')}</p>
          <input ref={input} type="file" multiple className="d-none" onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
        </div>

        {files.length > 0 && (
          <ul className="list-unstyled vstack gap-2 mt-2 overflow-auto" style={{ maxHeight: 180 }}>
            {files.map((f, i) => (
              <li key={fileKey(f)} className="rounded-2 border bg-body-tertiary px-3 py-2">
                <div className="d-flex align-items-center gap-2">
                  <span className="flex-grow-1 fw-semibold text-truncate">{f.name}</span>
                  <span className="small text-nowrap text-body-secondary">{formatSize(f.size)}</span>
                  <button
                    type="button"
                    aria-label={tr('Remove {item}', { item: f.name })}
                    onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                    className="btn-close"
                  />
                </div>
                <FileLabelInput file={f} labels={labels} onChange={setLabels} />
              </li>
            ))}
          </ul>
        )}
        <p className="form-text">
          {tr('Note: Attached files are not automatically checked — please make sure they relate to this lesson.')}
        </p>
      </div>
    </Dialog>
  )
}
