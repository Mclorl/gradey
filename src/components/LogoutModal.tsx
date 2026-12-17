import { useEffect } from 'react'

export default function LogoutModal({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onCancel])
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#1c1a26]/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div role="alertdialog" aria-labelledby="logout-title" className="anim-card-pop flex w-full max-w-[400px] flex-col items-center gap-3 rounded-[20px] border-[1.5px] border-[#2c293e] bg-[#FAF3E0] px-7 pb-7 pt-8 text-center shadow-[0_20px_50px_#2c293e40]">
        <span className="flex size-[56px] items-center justify-center rounded-full bg-[#ffc94d]">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2c293e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </svg>
        </span>
        <h2 id="logout-title" className="font-inter-bold mt-1 text-[22px] text-[#2c293e]">
          Log out of Gradey?
        </h2>
        <p className="font-inter-regular text-[14.5px] leading-[21px] text-[#6b6156]">Your grades and progress are safely saved. Any active Pomodoro study timer will be paused.</p>
        <div className="mt-3 grid w-full grid-cols-2 gap-3">
          <button type="button" onClick={onCancel} className="font-inter-semibold h-[44px] cursor-pointer rounded-full border-[1.5px] border-[#2c293e] text-[15px] text-[#2c293e] transition-[transform,background-color] hover:bg-[#2c293e]/5 active:scale-95">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} autoFocus className="font-inter-semibold h-[44px] cursor-pointer rounded-full bg-[#2c293e] text-[15px] text-[#fffbf4] transition-transform hover:-translate-y-0.5 active:scale-95">
            Log Out
          </button>
        </div>
      </div>
    </div>
  )
}
