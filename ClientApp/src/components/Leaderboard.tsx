import { tr } from '../lib/i18n'
import { createPortal } from 'react-dom'

export interface Row {
  id: string
  name: string
  level: number
  exp: number
  you: boolean
}

export default function Leaderboard({ open, rows: input, onClose }: { open: boolean; rows: Row[]; onClose: () => void }) {
  const rows = [...input].sort((a, b) => b.level - a.level || b.exp - a.exp)
  return createPortal(
    <>
      <div className={`offcanvas-backdrop fade ${open ? 'show' : 'pe-none'}`} onClick={onClose} />
      <aside aria-label={tr('Leaderboard')} className={`offcanvas offcanvas-end journey-board ${open ? 'show' : ''}`}>
        <div className="offcanvas-header">
          <h2 className="offcanvas-title font-zilla">{tr('LEADERBOARD')}</h2>
          <button type="button" onClick={onClose} aria-label={tr('Close leaderboard')} className="btn-close" />
        </div>
        <ol className="offcanvas-body gradey-scroll list-unstyled vstack gap-2">
          {rows.map((r, i) => (
            <li
              key={r.id}
              className={`d-flex align-items-center gap-3 rounded-2 border px-3 py-2 ${
                r.you ? 'border-success bg-success-subtle' : 'bg-white'
              }`}
            >
              <span className="font-zilla fs-5">{i + 1}</span>
              <span className="flex-grow-1 overflow-hidden">
                <span className="d-block fw-semibold text-truncate">{r.you ? tr('{name} (You)', { name: r.name }) : r.name}</span>
                <span className="d-block small text-body-tertiary">{tr('Level {n}', { n: r.level })}</span>
              </span>
              <img alt="" src="/assets/d70eb.svg" width={16} height={16} />
              <span className="fw-bold text-nowrap text-success">{r.exp} EXP</span>
            </li>
          ))}
        </ol>
      </aside>
    </>,
    document.body,
  )
}
