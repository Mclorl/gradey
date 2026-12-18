import { useState } from 'react'
import { tr } from '../lib/i18n'
import { AmberLayers, Stage, Wordmark } from './AmberBackdrop'

export default function LoadingScreen({
  duration,
  leaving,
  forcedVariant,
}: {
  duration: number
  leaving: boolean
  forcedVariant?: number | null
}) {
  const [variant] = useState(() => (forcedVariant === 1 || forcedVariant === 2 ? forcedVariant : Math.random() < 0.5 ? 1 : 2))

  return (
    <div
      role="status"
      aria-live="polite"
      className={`loading-screen d-flex flex-column ${leaving ? 'pe-none opacity-0' : 'opacity-100'}`}
    >
      <div className="amber-backdrop">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>
      <header className="amber-header navbar justify-content-center">
        <Wordmark />
      </header>
      <main className="anim-stagger position-relative flex-grow-1 d-flex flex-column align-items-center justify-content-center px-4 pb-4 text-center">
        <div className="loading-mascot">
          <span aria-hidden className="loading-glow" />
          <img
            alt=""
            className="pixelated"
            src={variant === 1 ? '/images/loading/gradey-bounce.gif' : '/images/loading/character-jump.gif'}
          />
        </div>
        <h2 className="h1 mt-2">{tr('Getting things ready…')}</h2>
        <p className="mt-1 fs-6 text-body-secondary">{tr('Hang on tight, your learning space is loading.')}</p>
        <div className="progress loading-progress mt-4">
          <div
            className="progress-bar bg-dark gradey-bar-sheen"
            style={{ animation: `loading-fill ${duration}ms cubic-bezier(0.22, 0.1, 0.25, 1) forwards` }}
          />
        </div>
        <p className="mt-3 small fw-medium text-body-secondary">{tr('Preparing tracks, grades & daily quests')}</p>
      </main>
      <p className="position-relative pb-4 text-center small fw-semibold text-body-secondary">Gradey® 2026</p>
    </div>
  )
}
