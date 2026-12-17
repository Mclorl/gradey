import type { ReactNode } from 'react'
import { STAGE_NAMES, type Level } from '../data/levels'

/** Shared frame for task pages (uses the #e9eef6 page background from the design). */
export default function PageShell({ level, onBack, children }: { level: Level; onBack: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 overflow-auto bg-[#e9eef6]">
      <div className="anim-page-in mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 py-8 md:py-14">
        <button
          type="button"
          onClick={onBack}
          className="font-inter-semibold flex w-fit cursor-pointer items-center gap-2 rounded-[8px] px-3 py-2 text-[15px] text-[#2c293e] transition-[transform,background-color] hover:bg-white/70 active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back to journey
        </button>

        <section className="rounded-[12px] border-3 border-[#5e422a] bg-[#fff3d1] shadow-[0_10px_0_#5e422a]">
          <header className="flex items-start justify-between gap-4 border-b-3 border-dashed border-[#5e422a]/40 px-5 pb-5 pt-4 md:px-7">
            <div>
              <p className="font-inter-bold text-[12px] uppercase tracking-[0.14em] text-[#8a6a48]">
                Stage · {STAGE_NAMES[level.stage]}
              </p>
              <h1 className="font-zilla mt-1 text-[23px] leading-tight text-[#454545]">{level.heading}</h1>
              <p className="font-zilla mt-2 text-[26px] leading-tight text-black md:text-[30px]">{level.topic.replace(/:$/, '')}</p>
              <p className="font-inter-medium mt-1 text-[16px] leading-[1.5] text-[#4a4338]">{level.task}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <img alt="" src="/assets/d70eb.svg" className="h-[40px] w-[42px]" />
              <span className="font-inter-bold whitespace-nowrap text-[23px] text-[#286947]">+ {level.exp} EXP</span>
            </div>
          </header>
          <div className="px-5 py-6 md:px-7">{children}</div>
        </section>
      </div>
    </div>
  )
}
