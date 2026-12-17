import { Btn, Dialog } from '../components/ui'
import type { Suggestion } from '../lib/game'

export default function SuggestionsModal({ items, onStart, onClose }: { items: Suggestion[]; onStart: (s: Suggestion) => void; onClose: () => void }) {
  return (
    <Dialog eyebrow="SMART SUGGESTIONS" title="Detailed recommendations" onClose={onClose} width={720} description="Focus your next session on the work that will make the most difference.">
      <div className="flex max-h-[55vh] flex-col gap-[20px] overflow-auto">
        {items.length === 0 && <p className="font-inter-regular text-[14px] text-[#66563c]">You're on track! Add grades or upcoming tasks to get personalized recommendations.</p>}
        {items.map((s) => (
          <div key={s.id} className="flex flex-col gap-[9px] rounded-[12px] border border-[#dcc69d] bg-[#fffcf5] p-[16px]">
            <div className="flex items-center justify-between gap-3">
              <p className="font-inter-bold truncate text-[17px] leading-[24px] text-[#2c293e]">{s.subject}</p>
              <span className="font-inter-bold shrink-0 rounded-[8px] bg-[#f6edd8] px-[8px] py-[4px] text-[11px] leading-[16px] text-[#66563c]">{s.cue}</span>
            </div>
            <p className="font-inter-semibold text-[15px] leading-[21px] text-[#2c293e]">{s.headline}</p>
            <p className="font-inter-regular text-[14px] leading-[20px] text-[#66563c]">{s.detail}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-inter-semibold text-[14px] leading-[20px] text-[#84561b]">{s.next}</p>
              <Btn v="chip" onClick={() => onStart(s)}>
                Start {s.minutes}m
              </Btn>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <p className="font-inter-bold text-[11px] leading-[16px] text-[#84561b]">YOUR NEXT STUDY SESSION</p>
        <Btn onClick={onClose}>Done</Btn>
      </div>
    </Dialog>
  )
}
