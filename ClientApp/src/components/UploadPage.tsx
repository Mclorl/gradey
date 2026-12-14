import { useRef, useState } from 'react'
import type { Level } from '../data/levels'
import { formatSize } from '../lib/files'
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
      <div className="flex flex-col gap-6">
        {/* Honor-system notice banner */}
        <div
          role="note"
          className="anim-card-pop flex items-start gap-3.5 rounded-2xl border border-[#dfb465] bg-[#fff5d8] px-4 py-3.5 text-[#5c3e14] shadow-[0_6px_18px_-14px_rgba(140,94,20,0.35)]"
        >
          <span
            aria-hidden
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#2c293e] text-[13px] font-extrabold text-[#ffd470]"
          >
            i
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-bold text-[#2c293e]">
              Heads up — submissions are not automatically checked
            </p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-[#684c20]">
              Gradey does not verify or grade the accuracy of your uploaded files, written answers, or sources. Please
              make sure everything you attach is genuine and directly related to this lesson ({topic}).
            </p>
          </div>
        </div>

        {/* Reference study materials context strip */}
        {referenceMaterials.length > 0 && (
          <div className="rounded-xl border border-[#e3cfa9] bg-[#f8f0dc] px-4 py-3 text-[13px] text-[#5e4d37]">
            <span className="font-bold text-[#2c293e]">
              Reference study material{referenceMaterials.length > 1 ? 's' : ''} for this track:{' '}
            </span>
            <span>{referenceMaterials.map((m) => m.name).join(', ')}</span>
          </div>
        )}

        {/* 1. Upload Work Files */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label className="text-[14px] font-bold text-[#2c293e]">1. Upload your completed work</label>
            <span className="text-[12px] text-[#7c6a50]">PDF, DOCX, PPTX, TXT, code files, or screenshots</span>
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
            className={`group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all duration-200 ${
              over
                ? 'scale-[1.01] border-[#286947] bg-[#eaf5e6] shadow-[0_12px_28px_-14px_rgba(40,105,71,0.3)]'
                : 'border-[#cbb58a] bg-white/85 hover:border-[#b48b47] hover:bg-white'
            }`}
          >
            <svg
              width="44"
              height="44"
              viewBox="0 0 14 14"
              shapeRendering="crispEdges"
              aria-hidden
              className="transition-transform duration-200 group-hover:-translate-y-1"
            >
              <rect x={2} y={8} width={10} height={4} fill="#5e422a" />
              <rect x={3} y={9} width={8} height={2} fill="#ffb545" />
              <rect x={6} y={2} width={2} height={6} fill="#286947" />
              <rect x={4} y={4} width={6} height={1} fill="#286947" />
              <rect x={5} y={3} width={4} height={1} fill="#286947" />
            </svg>
            <p className="font-zilla text-[21px] text-[#2c293e]">
              {over ? 'Drop files to attach' : 'Drag & drop your work files here'}
            </p>
            <p className="text-[13.5px] text-[#6b5c47]">
              or <span className="font-semibold text-[#286947] underline underline-offset-3">browse your computer</span>
            </p>
            <input
              ref={input}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>

          {files.length > 0 && (
            <ul className="mt-1 flex flex-col gap-2">
              {files.map((f, i) => {
                const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
                return (
                  <li
                    key={f.name + f.size}
                    className="anim-card-pop flex items-center gap-3 rounded-xl border border-[#dfc89c] bg-white px-3.5 py-2.5 shadow-[0_4px_12px_-10px_rgba(44,41,62,0.2)]"
                  >
                    <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2c293e] text-[10.5px] font-bold text-[#ffd470]">
                      {ext}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#2c293e]">{f.name}</p>
                      <p className="text-[12px] text-[#7c6d59]">{formatSize(f.size)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                      className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#6b5c47] transition-colors hover:bg-[#f7eedb] hover:text-[#b8432e]"
                    >
                      ×
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* 2. Written Solution / Summary / Code */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label htmlFor="written-work" className="text-[14px] font-bold text-[#2c293e]">
              2. Written answer, code, or lesson notes
            </label>
            <span className="text-[12px] text-[#7c6a50]">Optional if you attached files above</span>
          </div>
          <textarea
            id="written-work"
            rows={5}
            value={writtenWork}
            onChange={(e) => setWrittenWork(e.target.value)}
            placeholder={`Write your solution, key takeaways, or code for “${level.topic.replace(/:$/, '')}”…`}
            className="w-full resize-y rounded-xl border border-[#d6c29d] bg-white px-4 py-3 text-[14px] leading-relaxed text-[#2c293e] outline-none transition-all placeholder:text-[#9c8a70] focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
          />
        </div>

        {/* 3. Cited Sources & References */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label htmlFor="source-input" className="text-[14px] font-bold text-[#2c293e]">
              3. Sources &amp; references used
            </label>
            <span className="text-[12px] text-[#7c6a50]">Optional — keep links or textbook chapters for future review</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="source-input"
              value={sourceDraft}
              onChange={(e) => setSourceDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSource())}
              placeholder="e.g. https://learn.microsoft.com/en-us/dotnet/csharp/ or Textbook Ch. 3"
              className="h-11 flex-1 rounded-xl border border-[#d6c29d] bg-white px-3.5 text-[14px] text-[#2c293e] outline-none transition-all placeholder:text-[#9c8a70] focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
            />
            <Btn v="chip" className="h-11 shrink-0" onClick={addSource} disabled={!sourceDraft.trim()}>
              + Add source
            </Btn>
          </div>
          {sources.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {sources.map((src, i) => (
                <li
                  key={`${src}-${i}`}
                  className="anim-card-pop flex items-center justify-between gap-2 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-3.5 py-2 text-[13px]"
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-[#2c293e]">{src}</span>
                  <button
                    type="button"
                    aria-label="Remove source"
                    onClick={() => removeSource(i)}
                    className="cursor-pointer px-1 text-[#84561b] transition-colors hover:text-[#b8432e]"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[#e6d3ad] pt-4 sm:flex-row sm:items-center">
          <Btn v="ghost" onClick={onBack}>
            Cancel
          </Btn>
          <Btn
            v="emerald"
            disabled={!hasContent}
            onClick={handleSubmit}
            title={hasContent ? 'Submit work and claim EXP' : 'Attach a file, write an answer, or add a source first'}
          >
            Submit &amp; Claim +{level.exp} EXP
          </Btn>
        </div>
      </div>
    </PageShell>
  )
}
