import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'

/* ---------- Dialog (from the "Add a task" / "Filter" / "Detailed recommendations" frames) ---------- */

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
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-[#2c293e]/45 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-label={title}
        className="anim-card-pop my-auto flex w-full flex-col gap-[20px] rounded-[18px] border border-[#b99252] bg-[#fff9e8] p-[22px] shadow-[0px_14px_30px_0px_#2c293e3d] sm:p-[28px]"
        style={{ maxWidth: width }}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-[3px]">
            <p className="font-inter-bold text-[12px] leading-[17px] text-[#84561b]">{eyebrow}</p>
            <p className="font-inter-bold text-[22px] leading-[30px] text-[#2c293e] sm:text-[26px] sm:leading-[36px]">{title}</p>
          </div>
          <button type="button" aria-label="Close dialog" onClick={onClose} className={btn('ghost')}>
            ×
          </button>
        </div>
        {description && <p className="font-inter-regular text-[15px] leading-[21px] text-[#66563c]">{description}</p>}
        {children}
      </div>
    </div>
  )
}

type Variant = 'primary' | 'ghost' | 'chip' | 'chipOn' | 'dark' | 'danger'
export function btn(v: Variant, extra = '') {
  const base =
    'font-inter-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border px-[14px] py-[9px] text-[14px] leading-[20px] text-[#2c293e] transition-[transform,background-color,filter] duration-150 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50'
  const map: Record<Variant, string> = {
    primary: 'border-[#b68028] bg-[#ffb545] enabled:hover:brightness-105',
    ghost: 'border-[#dcc69d] bg-[#fffcf5] enabled:hover:bg-white',
    chip: 'border-[#dcc69d] bg-[#f6edd8] enabled:hover:bg-[#f1e2c0]',
    chipOn: 'border-[#2c293e] bg-[#2c293e] !text-[#fffbf4]',
    dark: 'border-[#2c293e] bg-[#2c293e] !text-[#fffbf4]',
    danger: 'border-[#a8452f] bg-[#c4553a] !text-white',
  }
  return `${base} ${map[v]} ${extra}`
}

export function Btn({ v = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: Variant }) {
  return <button type="button" className={btn(v, className)} {...p} />
}

/* Pill buttons from Manage Subjects / Friends frames */
export function Pill({ tone = 'dark', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'dark' | 'outline' | 'orange' | 'cream' }) {
  const t = {
    dark: 'border-2 border-[#2c293e] bg-[#2c293e] text-[#fffbf4]',
    outline: 'border-2 border-[#2c293e] text-[#2c293e] enabled:hover:bg-[#2c293e]/5',
    orange: 'border border-[#a16b24] bg-[#ffb545] text-[#2c293e]',
    cream: 'border border-[#e6d1a7] bg-[#fffaed] text-[#2c293e]',
  }[tone]
  return (
    <button
      type="button"
      className={`font-inter-medium inline-flex h-[33px] items-center justify-center gap-2 whitespace-nowrap rounded-[16.5px] px-[16px] text-[15px] leading-[22.5px] transition-[transform,filter] duration-150 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${t} ${className}`}
      {...p}
    />
  )
}

export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[14px] leading-[20px]">
      <p className="font-inter-bold text-[#2c293e]">{children}</p>
      {aside != null && <div className="font-inter-medium text-[#84561b]">{aside}</div>}
    </div>
  )
}

export function Input({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`font-inter-regular w-full rounded-[9px] border border-[#b9a98c] bg-white px-[13px] py-[10px] text-[14px] leading-[20px] text-[#44384a] outline-none transition-shadow placeholder:text-[#9c855f99] focus:shadow-[0_0_0_3px_#ffb54566] ${className}`}
      {...p}
    />
  )
}

type SelectOption = { value: string; label: string; disabled?: boolean }
type SelectGroup = { label: string; options: SelectOption[] }
export function Select({ value, onChange, options, groups, className = '', ariaLabel }: { value: string; onChange: (v: string) => void; options?: SelectOption[]; groups?: SelectGroup[]; className?: string; ariaLabel?: string }) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`font-inter-medium cursor-pointer rounded-[9px] border border-[#b9a98c] bg-white px-[11px] py-[9px] text-[14px] text-[#2c293e] outline-none focus:shadow-[0_0_0_3px_#ffb54566] ${className}`}
    >
      {options?.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
      ))}
      {groups?.map((g) => (
        <optgroup key={g.label} label={g.label}>
          {g.options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>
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
      className={`relative h-[26px] w-[46px] shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ${on ? 'border-[#2c293e] bg-[#2c293e]' : 'border-[#b9a98c] bg-[#f6edd8]'}`}
    >
      <span className={`absolute top-[2px] block size-[18px] rounded-full transition-[left,background-color] duration-200 ${on ? 'left-[22px] bg-[#ffb545]' : 'left-[2px] bg-white'}`} />
    </button>
  )
}

export function Check({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className="relative size-[22.268px] shrink-0 cursor-pointer transition-transform active:scale-90">
      <span className={`absolute inset-0 rounded-[5.746px] border-[1.437px] ${on ? 'border-[#544f72] bg-[#544f72]' : 'border-[#544f72] bg-white'}`} />
      {on && (
        <span className="absolute inset-[16.13%_29.03%_19.76%_22.58%]">
          <span className="absolute inset-[0_-21.12%_-4.1%_0]">
            <img alt="" className="block size-full max-w-none" src="/assets/59265de9483785fe.svg" />
          </span>
        </span>
      )}
    </button>
  )
}

/* Cards from the Manage Subjects / Friends frames */
export function Card({ className = '', children, thick = false }: { className?: string; children: ReactNode; thick?: boolean }) {
  return <section className={`rounded-[16px] border-[#e6d1a7] bg-[#fffaed] ${thick ? 'border-3' : 'border'} ${className}`}>{children}</section>
}

export function SectionTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-[3px]">
        <p className="font-inter-bold text-[22px] leading-[34px] text-[#2c293e] sm:text-[24px]">{title}</p>
        {sub && <p className="font-inter-regular text-[13px] leading-[18px] text-[#454545]">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export function CountPill({ children }: { children: ReactNode }) {
  return (
    <div className="font-inter-semibold flex h-[40.986px] min-w-[140px] items-center justify-center rounded-[20.493px] bg-[#ffebb5] px-5 text-[16.394px] leading-[23.225px] text-[#2c293e]">{children}</div>
  )
}

export function PageWrap({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`anim-page-in mx-auto flex w-full max-w-[1356px] flex-col gap-[28px] px-4 pb-16 pt-8 sm:px-[42px] sm:pt-[70px] ${className}`}>{children}</div>
}

/* ---------- Calendar ("Choose to-do deadline" frame) ---------- */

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
    <div className="flex w-full flex-col gap-[10px]">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => move(-1)} className="font-inter-semibold flex h-[38px] w-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#dcc69d] bg-[#fffcf5] text-[22px] text-[#2c293e] transition-transform active:scale-90">
          ‹
        </button>
        <p className="font-inter-bold text-[16px] text-[#2c293e]">{first.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
        <button type="button" aria-label="Next month" onClick={() => move(1)} className="font-inter-semibold flex h-[38px] w-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-[#dcc69d] bg-[#fffcf5] text-[22px] text-[#2c293e] transition-transform active:scale-90">
          ›
        </button>
      </div>
      <div className="grid min-h-[230px] grid-cols-7 content-start gap-[4px]">
        {WD.map((w) => (
          <div key={w} className="font-inter-regular flex h-[26px] items-center justify-center text-[12px] text-[#66563c]">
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
              className={`font-inter-semibold relative flex h-[37px] cursor-pointer items-center justify-center rounded-[8px] border text-[14px] transition-[transform,background-color] duration-150 hover:-translate-y-0.5 active:scale-90 ${on ? 'border-[#b68028] bg-[#ffb545] text-[#2c293e]' : 'border-[#dcc69d] bg-[#fffcf5] text-[#2c293e]'}`}
            >
              {d}
              {mark && <span className="absolute bottom-[3px] left-1/2 size-[6px] -translate-x-1/2 rounded-full" style={{ background: mark }} />}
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
    const t = setTimeout(() => setShown(null), 2800)
    return () => clearTimeout(t)
  }, [msg])
  if (!shown) return null
  return (
    <div key={shown.id} role="status" className="anim-card-pop font-inter-semibold fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 rounded-[12px] border border-[#b68028] bg-[#2c293e] px-5 py-3 text-[14px] text-[#fffbf4] shadow-[0_10px_30px_#2c293e55]">
      {shown.msg}
    </div>
  )
}

/** Renders children at a fixed design size, scaled down to fit the available width. */
export function FitBox({ w, h, children, className = '' }: { w: number; h: number; children: ReactNode; className?: string }) {
  const [s, setS] = useState(1)
  const [el, setEl] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!el) return
    const up = () => setS(Math.min(1, el.clientWidth / w))
    up()
    const ro = new ResizeObserver(up)
    ro.observe(el)
    return () => ro.disconnect()
  }, [el, w])
  return (
    <div ref={setEl} className={`w-full ${className}`} style={{ maxWidth: w, height: h * s }}>
      <div className="relative origin-top-left" style={{ width: w, height: h, transform: s < 1 ? `scale(${s})` : undefined }}>
        {children}
      </div>
    </div>
  )
}

/**
 * Lays children out on a fixed-width design canvas (default 1440px) and scales it to the
 * available width, so every element keeps its designed position at any desktop size.
 * Below `minViewport` the normal responsive layout is used instead.
 */
export function DesignCanvas({ w = 1440, minViewport = 1024, children }: { w?: number; minViewport?: number; children: ReactNode }) {
  const [outer, setOuter] = useState<HTMLDivElement | null>(null)
  const [inner, setInner] = useState<HTMLDivElement | null>(null)
  const [box, setBox] = useState({ s: 1, h: 0, on: typeof window !== 'undefined' && window.innerWidth >= minViewport })
  useEffect(() => {
    if (!outer) return
    const up = () => {
      const on = window.innerWidth >= minViewport
      setBox({ on, s: on ? outer.clientWidth / w : 1, h: inner?.offsetHeight ?? 0 })
    }
    up()
    const ro = new ResizeObserver(up)
    ro.observe(outer)
    if (inner) ro.observe(inner)
    window.addEventListener('resize', up)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', up)
    }
  }, [outer, inner, w, minViewport])
  if (!box.on)
    return (
      <div ref={setOuter} className="w-full">
        {children}
      </div>
    )
  return (
    <div ref={setOuter} className="w-full overflow-hidden" style={{ height: box.h * box.s || undefined }}>
      <div ref={setInner} className="origin-top-left" style={{ width: w, transform: `scale(${box.s})` }}>
        {children}
      </div>
    </div>
  )
}
