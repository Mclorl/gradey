import type { ReactNode } from 'react'
import { STAGE_NAMES, type Level } from '../data/levels'

export default function PageShell({
  level,
  subjectLabel,
  topic,
  onBack,
  children,
}: {
  level: Level
  subjectLabel?: string
  topic?: string
  onBack: () => void
  children: ReactNode
}) {
  return (
    <div className="absolute inset-0 z-30 overflow-auto bg-gradient-to-b from-[#fffbf2] via-[#fff2d6] to-[#f7e4be]">
      <div className="anim-page-in mx-auto flex w-full max-w-[860px] flex-col gap-5 px-4 py-7 sm:px-6 md:py-10">
        <button
          type="button"
          onClick={onBack}
          className="flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-[#e3cfa9] bg-[#fffaf0] px-3.5 py-2 text-[14px] font-semibold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-white active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back to Journey Map
        </button>

        <section className="overflow-hidden rounded-2xl border-2 border-[#a87e34] bg-[#fffaf0] shadow-[0_6px_0_rgba(140,101,37,0.18),0_20px_40px_-18px_rgba(44,41,62,0.22)]">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e6d3ad] bg-[#fff3d1] px-6 py-5 sm:px-7">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#84561b]">
                <span>Stage · {STAGE_NAMES[level.stage]}</span>
                {subjectLabel && (
                  <>
                    <span>·</span>
                    <span>{subjectLabel}</span>
                  </>
                )}
              </div>
              <p className="font-zilla mt-1 text-[17px] text-[#5e4d37]">{level.heading}</p>
              <h1 className="font-zilla mt-0.5 text-[26px] leading-snug text-[#2c293e] sm:text-[30px]">
                {level.topic.replace(/:$/, '')}
              </h1>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#524636]">{level.task}</p>
              {topic && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#dfc89a] bg-[#fffaf0] px-2.5 py-1 text-[12px] font-semibold text-[#6b5535]">
                  Target Topic: <span className="text-[#2c293e]">{topic}</span>
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[#c7dec2] bg-[#eaf5e6] px-3.5 py-2">
              <img alt="" src="/assets/d70eb.svg" className="size-7" />
              <span className="text-[18px] font-bold tabular-nums text-[#286947]">+{level.exp} EXP</span>
            </div>
          </header>
          <div className="p-6 sm:p-7">{children}</div>
        </section>
      </div>
    </div>
  )
}
