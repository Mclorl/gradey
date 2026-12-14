import { createPortal } from 'react-dom'

export interface Row {
  id: string
  name: string
  level: number
  exp: number
  you: boolean
}

export default function Leaderboard({ open, rows: input, onClose }: { open: boolean; rows: Row[]; onClose: () => void }) {
  const rows = [...input].sort((a, b) => b.level - a.level || b.exp - a.exp)
  return createPortal(
    <div className={`fixed inset-0 z-[95] ${open ? '' : 'pointer-events-none'}`}>
      <div
        className={`absolute inset-0 bg-[#181524]/45 backdrop-blur-[2px] transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <aside
        aria-label="Leaderboard"
        className={`absolute bottom-0 right-0 top-[78px] flex w-[min(360px,100%)] flex-col border-l-2 border-[#5e422a] bg-[#fff4d6] shadow-2xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#5e422a]/35 px-5 py-4">
          <h2 className="font-zilla text-[22px] text-[#3d3328]">LEADERBOARD</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#cfa864] bg-[#fffaf0] text-lg font-bold text-[#5e422a] hover:bg-white"
          >
            ×
          </button>
        </div>
        <ol className="gradey-scroll flex flex-col gap-2 overflow-auto p-4">
          {rows.map((r, i) => (
            <li
              key={r.id}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                r.you ? 'border-[#286947] bg-[#e3f3dc]' : 'border-[#dec69b] bg-white/85'
              }`}
            >
              <span className="font-zilla w-6 text-center text-[19px] text-[#5e422a]">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-[#2c293e]">
                  {r.you ? `${r.name} (You)` : r.name}
                </span>
                <span className="block text-[11.5px] font-medium text-[#7a6d5d]">Level {r.level}</span>
              </span>
              <img alt="" src="/assets/d70eb.svg" className="size-4" />
              <span className="text-[14px] font-bold tabular-nums text-[#286947]">{r.exp} EXP</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>,
    document.body,
  )
}
