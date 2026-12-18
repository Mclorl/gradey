import { useRef, useState } from 'react'
import type { Level } from '../data/levels'
import { formatSize } from '../lib/files'
import { tr } from '../lib/i18n'
import type { FileMeta } from '../lib/types'
import PageShell from './PageShell'
import { Btn } from './ui'

export interface SubmissionPayload {
  files: File[]
  writtenWork: string
  sources: string[]
}

export default function UploadPage({
  level,
  subjectName,
  subjectCode,
  topic,
  referenceMaterials,
  onBack,
  onSubmit,
}: {
  level: Level
  subjectName: string
  subjectCode?: string
  topic: string
  referenceMaterials: FileMeta[]
  onBack: () => void
  onSubmit: (payload: SubmissionPayload) => void
}) {
  const [files, setFiles] = useState<File[]>([])
  const [writtenWork, setWrittenWork] = useState('')
  const [sourceDraft, setSourceDraft] = useState('')
  const [sources, setSources] = useState<string[]>([])
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const addFiles = (list: FileList | null) => {
    const picked = Array.from(list ?? [])
    if (!picked.length) return
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => f.name + f.size))
      return [...prev, ...picked.filter((f) => !seen.has(f.name + f.size))]
    })
  }

  const addSource = () => {
    const clean = sourceDraft.trim()
    if (!clean) return
    if (!sources.includes(clean)) {
      setSources((prev) => [...prev, clean])
    }
    setSourceDraft('')
  }

  const removeSource = (idx: number) => {
    setSources((prev) => prev.filter((_, i) => i !== idx))
  }

  const hasContent =
    files.length > 0 || writtenWork.trim().length > 0 || sources.length > 0 || sourceDraft.trim().length > 0

  const handleSubmit = () => {
    if (!hasContent) return
    const pending = sourceDraft.trim()
    const mergedSources = pending && !sources.includes(pending) ? [...sources, pending] : sources
    onSubmit({
      files,
      writtenWork: writtenWork.trim(),
      sources: mergedSources,
    })
  }

  return (
    <PageShell
      level={level}
      subjectLabel={subjectCode ? `${subjectCode} · ${subjectName}` : subjectName}
      topic={topic}
      onBack={onBack}
    >
      <div className="vstack gap-4">
        {/* Honor-system notice banner */}
        <div role="note" className="alert alert-warning d-flex align-items-start gap-3 anim-card-pop">
          <span aria-hidden className="icon-tile icon-tile-xs rounded-circle bg-dark text-white fw-bold">
            i
          </span>
          <div>
            <p className="fw-bold text-body">{tr('Heads up — submissions are not automatically checked')}</p>
            <p className="mt-1">
              {tr(
                'Gradey does not verify or grade the accuracy of your uploaded files, written answers, or sources. Please make sure everything you attach is genuine and directly related to this lesson ({topic}).',
                { topic },
              )}
            </p>
          </div>
        </div>

        {/* Reference study materials context strip */}
        {referenceMaterials.length > 0 && (
          <div className="rounded-2 border bg-body-secondary px-3 py-2 text-break text-body-secondary">
            <span className="fw-bold text-body">
              {tr('Reference study materials for this track:')}{' '}
            </span>
            <span>{referenceMaterials.map((m) => m.label || m.name).join(', ')}</span>
          </div>
        )}

        {/* 1. Upload Work Files */}
        <div>
          <div className="d-flex flex-wrap align-items-baseline justify-content-between column-gap-3">
            <label className="form-label">{tr('1. Upload your completed work')}</label>
            <span className="small text-body-tertiary">{tr('PDF, DOCX, PPTX, TXT, code files, or screenshots')}</span>
          </div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => input.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              addFiles(e.dataTransfer.files)
            }}
            className={`dropzone py-4 ${over ? 'dropzone-over' : ''}`}
          >
            <svg width="44" height="44" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden>
              <rect x={2} y={8} width={10} height={4} fill="#5e422a" />
              <rect x={3} y={9} width={8} height={2} fill="#ffb545" />
              <rect x={6} y={2} width={2} height={6} fill="#286947" />
              <rect x={4} y={4} width={6} height={1} fill="#286947" />
              <rect x={5} y={3} width={4} height={1} fill="#286947" />
            </svg>
            <p className="font-zilla fs-5 mt-2">{over ? tr('Drop files to attach') : tr('Drag & drop your work files here')}</p>
            <p className="text-body-secondary">
              {tr('or')} <span className="fw-semibold text-success text-decoration-underline">{tr('browse your computer')}</span>
            </p>
            <input
              ref={input}
              type="file"
              multiple
              className="d-none"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>

          {files.length > 0 && (
            <ul className="list-unstyled vstack gap-2 mt-2">
              {files.map((f, i) => {
                const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
                return (
                  <li key={f.name + f.size} className="d-flex align-items-center gap-3 rounded-2 border bg-white px-3 py-2 anim-card-pop">
                    <span className="file-ext">{ext}</span>
                    <div className="flex-grow-1 overflow-hidden">
                      <p className="fw-semibold text-truncate">{f.name}</p>
                      <p className="small text-body-tertiary">{formatSize(f.size)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={tr('Remove {item}', { item: f.name })}
                      onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                      className="btn-close"
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* 2. Written Solution / Summary / Code */}
        <div>
          <div className="d-flex flex-wrap align-items-baseline justify-content-between column-gap-3">
            <label htmlFor="written-work" className="form-label">
              {tr('2. Written answer, code, or lesson notes')}
            </label>
            <span className="small text-body-tertiary">{tr('Optional if you attached files above')}</span>
          </div>
          <textarea
            id="written-work"
            rows={5}
            value={writtenWork}
            onChange={(e) => setWrittenWork(e.target.value)}
            placeholder={tr('Write your solution, key takeaways, or code for “{topic}”…', { topic: level.topic.replace(/:$/, '') })}
            className="form-control"
          />
        </div>

        {/* 3. Cited Sources & References */}
        <div>
          <div className="d-flex flex-wrap align-items-baseline justify-content-between column-gap-3">
            <label htmlFor="source-input" className="form-label">
              {tr('3. Sources & references used')}
            </label>
            <span className="small text-body-tertiary">{tr('Optional — keep links or textbook chapters for future review')}</span>
          </div>
          <div className="d-flex flex-column flex-sm-row gap-2">
            <input
              id="source-input"
              value={sourceDraft}
              onChange={(e) => setSourceDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSource())}
              placeholder={tr('e.g. https://learn.microsoft.com/en-us/dotnet/csharp/ or Textbook Ch. 3')}
              className="form-control"
            />
            <Btn v="chip" onClick={addSource} disabled={!sourceDraft.trim()}>
              {tr('+ Add source')}
            </Btn>
          </div>
          {sources.length > 0 && (
            <ul className="list-unstyled vstack gap-2 mt-2">
              {sources.map((src, i) => (
                <li
                  key={`${src}-${i}`}
                  className="d-flex align-items-center justify-content-between gap-2 rounded-2 border bg-body-tertiary px-3 py-2 anim-card-pop"
                >
                  <span className="fw-medium text-truncate">{src}</span>
                  <button type="button" aria-label={tr('Remove source')} onClick={() => removeSource(i)} className="btn-close" />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Bar */}
        <div className="d-flex flex-column-reverse flex-sm-row justify-content-between gap-2 border-top pt-3">
          <Btn v="ghost" onClick={onBack}>
            {tr('Cancel')}
          </Btn>
          <Btn
            v="emerald"
            disabled={!hasContent}
            onClick={handleSubmit}
            title={hasContent ? tr('Submit work and claim EXP') : tr('Attach a file, write an answer, or add a source first')}
          >
            {tr('Submit & Claim +{exp} EXP', { exp: level.exp })}
          </Btn>
        </div>
      </div>
    </PageShell>
  )
}
