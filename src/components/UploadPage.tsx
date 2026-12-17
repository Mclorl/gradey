import { useRef, useState } from 'react'
import type { Level } from '../data/levels'
import PageShell from './PageShell'

function formatSize(b: number) {
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  return `${(b / 1024 / 1024).toFixed(1)} MB`
}

export default function UploadPage({ level, onBack, onSubmit }: { level: Level; onBack: () => void; onSubmit: (files: File[]) => void }) {
  const [files, setFiles] = useState<File[]>([])
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const add = (list: FileList | null) => {
    // Copy now: FileList is live and empties once the input is reset, before the updater runs.
    const picked = Array.from(list ?? [])
    if (!picked.length) return
    setFiles((prev) => {
      const seen = new Set(prev.map((f) => f.name + f.size))
      return [...prev, ...picked.filter((f) => !seen.has(f.name + f.size))]
    })
  }

  return (
    <PageShell level={level} onBack={onBack}>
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
          add(e.dataTransfer.files)
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[12px] border-3 border-dashed px-6 py-10 text-center transition-[background-color,border-color,transform] duration-200 active:scale-[0.99] ${
          over ? 'scale-[1.01] border-[#286947] bg-[#eaf6e4]' : 'border-[#5e422a]/60 bg-white/60 hover:bg-white'
        }`}
      >
        <svg width="56" height="56" viewBox="0 0 14 14" shapeRendering="crispEdges" aria-hidden className={over ? 'anim-level-bob' : ''}>
          <rect x={2} y={8} width={10} height={4} fill="#5e422a" />
          <rect x={3} y={9} width={8} height={2} fill="#ffcd52" />
          <rect x={6} y={2} width={2} height={6} fill="#286947" />
          <rect x={4} y={4} width={6} height={1} fill="#286947" />
          <rect x={5} y={3} width={4} height={1} fill="#286947" />
        </svg>
        <p className="font-zilla text-[23px] text-[#454545]">{over ? 'Drop to add your files' : 'Drag & drop your work here'}</p>
        <p className="font-inter-medium text-[15px] text-[#6b6156]">
          or <span className="text-[#286947] underline underline-offset-4">browse your computer</span> · any file type
        </p>
        <input
          ref={input}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-5 flex flex-col gap-2">
          {files.map((f, i) => {
            const ext = f.name.includes('.') ? f.name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE'
            return (
              <li key={f.name + f.size} className="anim-card-pop flex items-center gap-3 rounded-[10px] border-2 border-[#5e422a]/70 bg-white px-3 py-2.5">
                <span className="font-inter-bold flex h-9 w-12 shrink-0 items-center justify-center rounded-[6px] bg-[#2c293e] text-[11px] text-[#ffcd52]">{ext}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-inter-semibold truncate text-[15px] text-[#2c293e]">{f.name}</p>
                  <p className="font-inter-medium text-[13px] text-[#7a7064]">{formatSize(f.size)}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#5e422a] transition-[transform,background-color] hover:bg-[#fff3d1] active:scale-90"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-6 flex flex-col-reverse items-stretch justify-end gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onBack}
          className="font-inter-medium h-[44px] cursor-pointer rounded-[8px] bg-[#ffe4a0] px-5 text-[16px] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!files.length}
          onClick={() => onSubmit(files)}
          className="font-zilla h-[48px] rounded-[12px] border-3 border-[#5e422a] bg-[#286947] px-6 text-[21px] text-white shadow-[0_5px_0_#5e422a] transition-[transform,box-shadow,opacity] enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:translate-y-1 enabled:active:shadow-[0_1px_0_#5e422a] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Submit {files.length > 0 ? `${files.length} file${files.length > 1 ? 's' : ''}` : 'work'}
        </button>
      </div>
    </PageShell>
  )
}
