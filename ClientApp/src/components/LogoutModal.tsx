import { useEffect } from 'react'
import { createPortal } from 'react-dom'

export default function LogoutModal({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', k)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = prev
    }
  }, [onCancel])

  return createPortal(
    <div
      className="anim-backdrop-in fixed inset-0 z-[110] flex items-center justify-center bg-[#181524]/60 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        role="alertdialog"
        aria-labelledby="logout-title"
        className="anim-card-pop flex w-full max-w-[400px] flex-col items-center gap-3 rounded-2xl border border-[#d6bc8b] bg-[#fffaf0] px-7 pb-7 pt-8 text-center shadow-[0_24px_56px_rgba(32,24,14,0.34)]"
      >
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[#ffe09a] text-[#2c293e]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
        </span>
        <h2 id="logout-title" className="mt-1 text-[21px] font-bold tracking-[-0.02em] text-[#2c293e]">
          Log out of Gradey?
        </h2>
        <p className="text-[14px] leading-relaxed text-[#6b5c47]">
          Your grades, tracks, and progress are safely saved. Any active Pomodoro timer will pause.
        </p>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 cursor-pointer rounded-xl border border-[#d6c29d] bg-white text-[14px] font-semibold text-[#2c293e] transition-colors hover:bg-[#f7eedb]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className="h-11 cursor-pointer rounded-xl bg-[#2c293e] text-[14px] font-semibold text-[#fffbf4] transition-all hover:bg-[#383450] active:scale-[0.98]"
          >
            Log Out
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
