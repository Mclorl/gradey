import { Btn, Dialog } from '../components/ui'
import type { Suggestion } from '../lib/game'

export default function SuggestionsModal({
  items,
  onStart,
  onClose,
}: {
  items: Suggestion[]
  onStart: (s: Suggestion) => void
  onClose: () => void
}) {
  return (
    <Dialog
      eyebrow="SMART SUGGESTIONS"
      title="Detailed recommendations"
      onClose={onClose}
      width={680}
      description="Prioritized focus areas based on your current grades, target goals, and upcoming deadlines."
    >
      <div className="flex max-h-[55vh] flex-col gap-3.5 overflow-auto pr-1">
        {items.length === 0 && (
          <p className="py-4 text-[14px] text-[#6b5c47]">
            You’re on track! Record scores or add upcoming tasks to generate tailored recommendations.
          </p>
        )}
        {items.map((s) => (
          <div key={s.id} className="flex flex-col gap-2 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate text-[16px] font-bold text-[#2c293e]">{s.subject}</p>
              <span className="shrink-0 rounded-lg bg-[#f6ebd3] px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#755320]">
                {s.cue}
              </span>
            </div>
            <p className="text-[14.5px] font-semibold text-[#2c293e]">{s.headline}</p>
            <p className="text-[13.5px] leading-relaxed text-[#6b5c47]">{s.detail}</p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#84561b]">{s.next}</p>
              <Btn v="primary" className="!py-1.5 !text-[13px]" onClick={() => onStart(s)}>
                Start {s.minutes}m focus
              </Btn>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#84561b]">Next study session</p>
        <Btn onClick={onClose}>Done</Btn>
      </div>
    </Dialog>
  )
}
