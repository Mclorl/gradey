export interface Row {
  id: string
  name: string
  level: number
  exp: number
  you: boolean
}

/** Collapsible leaderboard ranked by registered users' level, then EXP. */
export default function Leaderboard({ open, rows: input, onClose }: { open: boolean; rows: Row[]; onClose: () => void }) {
  const rows = [...input].sort((a, b) => b.level - a.level || b.exp - a.exp)
  return (
    <div className={`fixed inset-0 z-[60] ${open ? '' : 'pointer-events-none'}`}>
      <div
        className={`absolute inset-0 bg-[#2c293e]/30 transition-opacity duration-[350ms] ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <aside
        aria-label="Leaderboard"
        className={`absolute right-0 top-[96px] bottom-0 flex w-[min(360px,100%)] flex-col border-l-3 border-[#5e422a] bg-[#fff3d1] transition-transform duration-[350ms] ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b-3 border-dashed border-[#5e422a]/40 px-5 py-4">
          <h2 className="font-zilla text-[23px] text-[#454545]">LEADERBOARD</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="relative h-[59.792px] w-[32.853px] cursor-pointer transition-transform active:scale-90"
          >
            <span className="absolute left-1/2 top-1/2 block h-[32.853px] w-[59.792px] -translate-x-1/2 -translate-y-1/2 rotate-90">
              <img alt="" className="block size-full" src="/assets/ff32c.svg" />
            </span>
          </button>
        </div>
        <ol className="flex flex-col gap-2 overflow-auto p-4">
          {rows.map((r, i) => (
            <li
              key={r.id}
              className={`flex items-center gap-3 rounded-[10px] border-2 px-3 py-2.5 ${r.you ? 'border-[#286947] bg-[#e3f3dc]' : 'border-[#5e422a]/40 bg-white/70'}`}
            >
              <span className="font-zilla w-6 text-center text-[20px] text-[#5e422a]">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="font-inter-semibold block truncate text-[15px] text-[#2c293e]">{r.you ? `${r.name} (You)` : r.name}</span>
                <span className="font-inter-medium block text-[12px] text-[#7a7064]">Level {r.level}</span>
              </span>
              <img alt="" src="/assets/d70eb.svg" className="h-[20px] w-[21px]" />
              <span className="font-inter-bold text-[15px] tabular-nums text-[#286947]">{r.exp} EXP</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}
