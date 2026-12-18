import { useEffect } from 'react'
import { tr } from '../lib/i18n'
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
    <div className="modal d-block anim-backdrop-in" onMouseDown={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal-dialog modal-dialog-centered modal-narrow">
        <div role="alertdialog" aria-labelledby="logout-title" className="modal-content anim-card-pop">
          <div className="modal-body text-center">
            <span className="icon-tile bg-warning">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </span>
            <h2 id="logout-title" className="mt-3">
              {tr('Log out of Gradey?')}
            </h2>
            <p className="mt-2 text-body-secondary">
              {tr('Your grades, tracks, and progress are safely saved. Any active Pomodoro timer will pause.')}
            </p>
            <div className="row g-2 mt-3">
              <div className="col">
                <button type="button" onClick={onCancel} className="btn btn-light btn-lg w-100">
                  {tr('Cancel')}
                </button>
              </div>
              <div className="col">
                <button type="button" onClick={onConfirm} autoFocus className="btn btn-dark btn-lg w-100">
                  {tr('Log Out')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
