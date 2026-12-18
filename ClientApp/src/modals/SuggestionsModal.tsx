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
      footer={
        <>
          <p className="eyebrow">Next study session</p>
          <Btn onClick={onClose}>Done</Btn>
        </>
      }
    >
      <div className="modal-scroll vstack gap-3">
        {items.length === 0 && (
          <p className="text-body-secondary">
            You’re on track! Record scores or add upcoming tasks to generate tailored recommendations.
          </p>
        )}
        {items.map((s) => (
          <div key={s.id} className="rounded-2 border bg-body-tertiary p-3">
            <div className="d-flex align-items-center justify-content-between gap-3">
              <p className="h5 text-truncate">{s.subject}</p>
              <span className="badge bg-body-secondary text-primary-emphasis">{s.cue}</span>
            </div>
            <p className="mt-2 fw-semibold">{s.headline}</p>
            <p className="mt-1 text-body-secondary">{s.detail}</p>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2">
              <p className="small fw-semibold text-primary-emphasis">{s.next}</p>
              <Btn size="sm" onClick={() => onStart(s)}>
                Start {s.minutes}m focus
              </Btn>
            </div>
          </div>
        ))}
      </div>
    </Dialog>
  )
}
