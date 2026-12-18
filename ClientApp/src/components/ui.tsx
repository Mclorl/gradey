import { useEffect, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

let openModalCount = 0

export function Dialog({
  eyebrow,
  title,
  onClose,
  children,
  width = 560,
  description,
  footer,
}: {
  eyebrow?: string
  title: string
  onClose: () => void
  children?: ReactNode
  width?: number
  description?: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    openModalCount += 1
    if (openModalCount === 1) document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      openModalCount = Math.max(0, openModalCount - 1)
      if (openModalCount === 0) document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div
      className="modal d-block anim-backdrop-in"
      style={{ '--bs-modal-width': `${width}px` } as CSSProperties}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div role="dialog" aria-modal="true" aria-label={title} className="modal-content anim-card-pop">
          <div className="modal-header">
            <div>
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              <h2 className="modal-title">{title}</h2>
            </div>
            <button type="button" className="btn-close" aria-label="Close dialog" onClick={onClose} />
          </div>
          {(description || children) && (
            <div className="modal-body vstack gap-3">
              {description && <p className="text-body-secondary">{description}</p>}
              {children}
            </div>
          )}
          {footer && <div className="modal-footer justify-content-between">{footer}</div>}
        </div>
      </div>
    </div>,
    document.body,
  )
}

const VARIANTS = {
  primary: 'btn-primary',
  ghost: 'btn-light',
  chip: 'btn-secondary',
  chipOn: 'btn-dark',
  dark: 'btn-dark',
  danger: 'btn-danger',
  emerald: 'btn-success',
}

export function Btn({
  v = 'primary',
  size,
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { v?: keyof typeof VARIANTS; size?: 'sm' | 'lg' }) {
  return <button type="button" className={`btn ${VARIANTS[v]} ${size ? `btn-${size}` : ''} ${className}`} {...p} />
}

const PILL_TONES = { dark: 'btn-dark', outline: 'btn-outline-dark', orange: 'btn-primary' }

export function Pill({
  tone = 'dark',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof PILL_TONES }) {
  return (
    <button
      type="button"
      className={`btn ${PILL_TONES[tone]} rounded-pill d-inline-flex align-items-center justify-content-center gap-2 ${className}`}
      {...p}
    />
  )
}

export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="form-label d-flex align-items-center justify-content-between gap-3">
      <p>{children}</p>
      {aside != null && <div className="small fw-medium text-primary-emphasis">{aside}</div>}
    </div>
  )
}

export function Input({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`form-control ${className}`} {...p} />
}

/** Number field that selects its value on focus and drops leading zeros. An empty field gives null. */
export function NumberInput({
  value,
  onChange,
  ...p
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> & {
  value: number | null
  onChange: (v: number | null) => void
}) {
  return (
    <Input
      type="number"
      value={value ?? ''}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const text = e.target.value.replace(/^0+(?=\d)/, '')
        if (text !== e.target.value) e.target.value = text
        onChange(text === '' ? null : Number(text))
      }}
      {...p}
    />
  )
}

export function Select({
  value,
  onChange,
  options,
  className = '',
  ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  className?: string
  ariaLabel?: string
}) {
  return (
    <select aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} className={`form-select ${className}`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

type SwitchProps = { on: boolean; onChange: (v: boolean) => void; label: string }

export function Toggle({ on, onChange, label }: SwitchProps) {
  return (
    <div className="form-switch">
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        className="form-check-input"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        onKeyDown={(e) => e.key === 'Enter' && onChange(!on)}
      />
    </div>
  )
}

export function Check({ on, onChange, label }: SwitchProps) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="form-check-input"
      checked={on}
      onChange={(e) => onChange(e.target.checked)}
      onKeyDown={(e) => e.key === 'Enter' && onChange(!on)}
    />
  )
}

export function Progress({
  value,
  label,
  color,
  sheen = false,
  className = '',
}: {
  value: number
  label: string
  color?: string
  sheen?: boolean
  className?: string
}) {
  const pct = Math.min(100, Math.max(0, value))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`progress ${className}`}
    >
      <div className={`progress-bar ${sheen ? 'gradey-bar-sheen' : ''}`} style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  )
}

export function Card({
  className = '',
  bodyClassName = '',
  children,
  accent = false,
}: {
  className?: string
  bodyClassName?: string
  children: ReactNode
  accent?: boolean
}) {
  return (
    <section className={`card ${accent ? 'card-accent' : ''} ${className}`}>
      <div className={`card-body ${bodyClassName}`}>{children}</div>
    </section>
  )
}

export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
      <div>
        <h2>{title}</h2>
        {sub && <p className="text-body-secondary">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function CountPill({ children }: { children: ReactNode }) {
  return (
    <span className="badge badge-lg rounded-pill border border-primary-subtle bg-primary-subtle text-body">{children}</span>
  )
}

export function PageWrap({ children }: { children: ReactNode }) {
  return <div className="container-xxl vstack gap-4 px-3 px-sm-4 pt-4 pt-sm-5 pb-5 anim-page-in">{children}</div>
}

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

export function Calendar({ value, onPick, marks = {} }: { value: string; onPick: (iso: string) => void; marks?: Record<string, string> }) {
  const init = value ? new Date(`${value}T00:00:00`) : new Date()
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() })
  const first = new Date(ym.y, ym.m, 1)
  const offset = (first.getDay() + 6) % 7
  const days = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const move = (n: number) => setYm(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }))

  return (
    <div className="vstack gap-3">
      <div className="d-flex align-items-center justify-content-between">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="btn btn-light btn-icon fs-5">
          ‹
        </button>
        <p className="fw-bold">{first.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
        <button type="button" aria-label="Next month" onClick={() => move(1)} className="btn btn-light btn-icon fs-5">
          ›
        </button>
      </div>
      <div className="calendar-grid">
        {WD.map((w) => (
          <div key={w} className="small text-center text-body-tertiary">
            {w}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const k = iso(ym.y, ym.m, d)
          const on = k === value
          const mark = marks[k]
          return (
            <button
              key={i}
              type="button"
              aria-label={k}
              aria-pressed={on}
              onClick={() => onPick(k)}
              className={`btn btn-sm px-0 position-relative ${on ? 'btn-primary' : 'btn-light'}`}
            >
              {d}
              {mark && <span className="calendar-mark" style={{ background: mark }} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Toast({ msg }: { msg: { id: number; msg: string } | null }) {
  const [shown, setShown] = useState<typeof msg>(null)
  useEffect(() => {
    if (!msg) return
    setShown(msg)
    const t = setTimeout(() => setShown(null), 3000)
    return () => clearTimeout(t)
  }, [msg])
  if (!shown) return null
  return createPortal(
    <div className="toast-container position-fixed bottom-0 start-50 translate-middle-x p-4">
      <div key={shown.id} role="status" data-bs-theme="dark" className="toast show anim-toast-in">
        <div className="toast-body d-flex align-items-center gap-2">
          <span aria-hidden className="toast-dot" />
          <span>{shown.msg}</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export function NoticeToast({ title, body, onClick, onClose }: { title: string; body: string; onClick?: () => void; onClose: () => void }) {
  return createPortal(
    <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1100 }}>
      <div className="toast show anim-toast-in border-0" role="status" aria-live="polite" style={{ minWidth: 300, maxWidth: 360, cursor: onClick ? 'pointer' : 'default', background: '#fff4d4', color: '#2c293e', boxShadow: '0 10px 28px rgba(44,41,62,.22)' }} onClick={onClick}>
        <div className="toast-body p-3">
          <div className="d-flex align-items-start gap-2">
            <span className="mt-1 d-inline-block rounded-circle flex-shrink-0" style={{ width: 10, height: 10, background: '#e74c3c', boxShadow: '0 0 0 3px rgba(231,76,60,.18)' }} />
            <div className="flex-grow-1">
              <p className="fw-bold mb-1">{title}</p>
              <p className="small mb-0" style={{ color: '#6d5c45' }}>{body}</p>
            </div>
            <button type="button" className="btn-close ms-1" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); onClose() }} />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
