import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

let openModalCount = 0

export function Dialog({
  eyebrow,
  title,
  onClose,
  children,
  width = 560,
  description,
}: {
  eyebrow: string
  title: string
  onClose: () => void
  children: ReactNode
  width?: number
  description?: ReactNode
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
      className="anim-backdrop-in fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#181524]/60 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-card-pop my-auto flex w-full flex-col gap-5 rounded-2xl border border-[#d6bc8b] bg-[#fffaf0] p-6 ring-1 ring-inset ring-white/70 shadow-[0_28px_64px_-14px_rgba(24,18,12,0.45)] sm:p-7"
        style={{ maxWidth: width }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6024]">{eyebrow}</p>
            <h2 className="text-[22px] font-bold leading-snug tracking-[-0.02em] text-[#2c293e] sm:text-[24px]">{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#e3cfa9] bg-[#fffdf7] text-lg font-semibold text-[#5f5343] transition-all duration-150 hover:rotate-90 hover:bg-[#f6ead0] hover:text-[#2c293e] active:scale-95"
          >
            ×
          </button>
        </div>
        {description && <p className="text-[14px] leading-relaxed text-[#66563c]">{description}</p>}
        {children}
      </div>
    </div>,
    document.body,
  )
}

type Variant = 'primary' | 'ghost' | 'chip' | 'chipOn' | 'dark' | 'danger' | 'emerald'

export function btn(v: Variant, extra = '') {
  const base =
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-4 py-2 text-[14px] font-semibold leading-5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:translate-y-0 enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45'
  const map: Record<Variant, string> = {
    primary: 'border-[#c48b2d] bg-[#ffb545] text-[#2c293e] shadow-[0_2px_0_rgba(130,81,16,0.22)] enabled:hover:bg-[#ffbe5c] enabled:hover:shadow-[0_6px_14px_-4px_rgba(196,139,45,0.36)]',
    ghost: 'border-[#e0cca5] bg-[#fffdf7] text-[#2c293e] enabled:hover:border-[#c9b081] enabled:hover:bg-white enabled:hover:shadow-[0_4px_12px_-6px_rgba(44,41,62,0.16)]',
    chip: 'border-[#e0cca5] bg-[#f7eedb] text-[#3d342a] enabled:hover:bg-[#f0e1c2]',
    chipOn: 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]',
    dark: 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2] shadow-[0_2px_8px_rgba(44,41,62,0.18)] enabled:hover:bg-[#383450] enabled:hover:shadow-[0_8px_18px_-6px_rgba(44,41,62,0.34)]',
    emerald: 'border-[#1f5337] bg-[#286947] text-white shadow-[0_2px_8px_rgba(40,105,71,0.22)] enabled:hover:bg-[#2f7a53] enabled:hover:shadow-[0_8px_18px_-6px_rgba(40,105,71,0.38)]',
    danger: 'border-[#a13b27] bg-[#c04831] text-white enabled:hover:bg-[#ad3e28] enabled:hover:shadow-[0_6px_16px_-6px_rgba(192,72,49,0.4)]',
  }
  return `${base} ${map[v]} ${extra}`
}

export function Btn({ v = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: Variant }) {
  return <button type="button" className={btn(v, className)} {...p} />
}

export function Pill({
  tone = 'dark',
  className = '',
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'dark' | 'outline' | 'orange' | 'cream' }) {
  const t = {
    dark: 'border-[#2c293e] bg-[#2c293e] text-[#fffbf4] enabled:hover:bg-[#383450]',
    outline: 'border-[#2c293e] bg-transparent text-[#2c293e] enabled:hover:bg-[#2c293e]/6',
    orange: 'border-[#b67d26] bg-[#ffb545] text-[#2c293e] enabled:hover:bg-[#ffbe5c]',
    cream: 'border-[#e4cfa6] bg-[#fffaf0] text-[#2c293e] enabled:hover:bg-white',
  }[tone]
  return (
    <button
      type="button"
      className={`inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] px-4 text-[14px] font-semibold transition-all duration-150 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${t} ${className}`}
      {...p}
    />
  )
}

export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[13.5px] leading-5">
      <p className="font-semibold text-[#2c293e]">{children}</p>
      {aside != null && <div className="text-[12.5px] font-medium text-[#84561b]">{aside}</div>}
    </div>
  )
}

export function Input({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-[#d6c29d] bg-white px-3.5 py-2.5 text-[14px] leading-5 text-[#2c293e] outline-none transition-shadow placeholder:text-[#9c8a70] focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30 ${className}`}
      {...p}
    />
  )
}

type SelectOption = { value: string; label: string; disabled?: boolean }
type SelectGroup = { label: string; options: SelectOption[] }

export function Select({
  value,
  onChange,
  options,
  groups,
  className = '',
  ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  options?: SelectOption[]
  groups?: SelectGroup[]
  className?: string
  ariaLabel?: string
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`cursor-pointer rounded-xl border border-[#d6c29d] bg-white px-3 py-2 text-[14px] font-medium text-[#2c293e] outline-none transition-shadow focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30 ${className}`}
    >
      {options?.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
      {groups?.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full border-[1.5px] transition-colors duration-200 ${
        on ? 'border-[#2c293e] bg-[#2c293e]' : 'border-[#cbb691] bg-[#efe4cd]'
      }`}
    >
      <span
        className={`absolute top-[3px] block size-5 rounded-full shadow-xs transition-all duration-200 ${
          on ? 'left-[22px] bg-[#ffb545]' : 'left-[3px] bg-white'
        }`}
      />
    </button>
  )
}

export function Check({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-md border-[1.5px] transition-all active:scale-90 ${
        on ? 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]' : 'border-[#8f7c60] bg-white hover:border-[#2c293e]'
      }`}
    >
      {on && (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" />
        </svg>
      )}
    </button>
  )
}

export function Card({
  className = '',
  children,
  accent = false,
}: {
  className?: string
  children: ReactNode
  accent?: boolean
}) {
  return (
    <section
      className={`rounded-2xl border bg-[#fffaf0] ring-1 ring-inset ring-white/65 transition-[transform,box-shadow,border-color] duration-200 ${
        accent
          ? 'border-[#b98c3e] shadow-[0_4px_0_rgba(140,101,37,0.16),0_14px_30px_-14px_rgba(44,41,62,0.18)]'
          : 'border-[#e6d3ad] shadow-[0_10px_28px_-18px_rgba(44,41,62,0.16)]'
      } ${className}`}
    >
      {children}
    </section>
  )
}

export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-[20px] font-bold leading-snug tracking-[-0.02em] text-[#2c293e] sm:text-[22px]">{title}</h2>
        {sub && <p className="text-[13.5px] leading-relaxed text-[#6b5c47]">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function CountPill({ children }: { children: ReactNode }) {
  return (
    <div className="inline-flex h-9 items-center justify-center rounded-full border border-[#e7cf9a] bg-[#ffefc4] px-4 text-[13.5px] font-semibold tabular-nums text-[#2c293e]">
      {children}
    </div>
  )
}

export function PageWrap({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`anim-page-in mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 pb-16 pt-7 sm:px-8 sm:pt-10 ${className}`}>
      {children}
    </div>
  )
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
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => move(-1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#e0cca5] bg-[#fffdf7] text-lg font-semibold text-[#2c293e] transition-colors hover:bg-[#f6ead0]"
        >
          ‹
        </button>
        <p className="text-[15px] font-bold text-[#2c293e]">{first.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => move(1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#e0cca5] bg-[#fffdf7] text-lg font-semibold text-[#2c293e] transition-colors hover:bg-[#f6ead0]"
        >
          ›
        </button>
      </div>
      <div className="grid min-h-[224px] grid-cols-7 content-start gap-1.5">
        {WD.map((w) => (
          <div key={w} className="flex h-6 items-center justify-center text-[11.5px] font-medium text-[#7c6b53]">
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
              className={`relative flex h-9 cursor-pointer items-center justify-center rounded-lg border text-[13.5px] font-semibold transition-all active:scale-95 ${
                on
                  ? 'border-[#b68028] bg-[#ffb545] text-[#2c293e]'
                  : 'border-[#e5d4b1] bg-[#fffdf7] text-[#2c293e] hover:bg-[#f8eed8]'
              }`}
            >
              {d}
              {mark && <span className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full" style={{ background: mark }} />}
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
    <div
      key={shown.id}
      role="status"
      className="anim-toast-in fixed bottom-6 left-1/2 z-[140] flex items-center gap-2.5 rounded-xl border border-[#c48b2d]/85 bg-[#2c293e]/95 px-5 py-3 text-[13.5px] font-semibold text-[#fffbf2] shadow-[0_18px_40px_rgba(30,27,43,0.38)] backdrop-blur-sm"
    >
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-[#ffb545]" />
      <span>{shown.msg}</span>
    </div>,
    document.body,
  )
}
