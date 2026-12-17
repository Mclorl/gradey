import { useEffect, useRef, useState } from 'react'
import { useUser } from '../lib/AppContext'
import { stats } from '../lib/game'
import type { Page } from '../lib/types'
import { AvatarBubble } from './Character'

function useCountUp(target: number) {
  const [value, setValue] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 900)
      setValue(Math.round(a + (target - a) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return value
}

function PressButton({ className = '', onClick, children, label, active, expanded }: { className?: string; onClick?: () => void; children: React.ReactNode; label?: string; active?: boolean; expanded?: boolean }) {
  const [k, setK] = useState(0)
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      aria-expanded={expanded}
      onClick={() => {
        setK((x) => x + 1)
        onClick?.()
      }}
      className={`relative flex h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] px-[16px] transition-[transform,filter] duration-150 hover:-translate-y-0.5 hover:brightness-[0.97] active:translate-y-0 active:scale-95 ${className}`}
    >
      <span key={k} className={`flex items-center ${k ? 'anim-press' : ''}`}>
        {children}
      </span>
      {active && <span className="absolute bottom-[-8px] left-1/2 h-[2px] w-[42px] -translate-x-1/2 rounded-[1px] bg-[#f77d31]" />}
    </button>
  )
}

type Item = { label: string; page?: Page; action?: 'logout'; mobile?: boolean; small?: boolean }

const MORE: Item[] = [
  { label: 'Home', page: 'home', mobile: true },
  { label: 'Profile', page: 'profile', mobile: true },
  { label: 'Grades', page: 'grades', mobile: true },
  { label: 'Settings', page: 'settings' },
  { label: 'Manage subjects', page: 'manage' },
  { label: 'Customize character', page: 'customize' },
  { label: 'Friends', page: 'friends' },
  { label: 'Help & Support', page: 'help', small: true },
  { label: 'About Gradey', page: 'about', small: true },
  { label: 'Log Out', action: 'logout', small: true },
]

const Rule = () => (
  <div className="my-[10px] h-[1.705px] w-[170.5px]">
    <img alt="" className="block h-[0.852px] w-[170.498px] max-w-none rotate-[-0.29deg]" src="/assets/3040510c483a64de.svg" />
  </div>
)

/** "More Options(....)" panel from the design. */
function Menu({ items, onPick, onClose, title = 'More Options' }: { items: Item[]; onPick: (i: Item) => void; onClose: () => void; title?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const down = (e: MouseEvent) => !ref.current?.parentElement?.contains(e.target as Node) && onClose()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('mousedown', down)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', down)
      window.removeEventListener('keydown', key)
    }
  }, [onClose])
  const big = items.filter((i) => !i.small)
  const small = items.filter((i) => i.small)
  const text = 'text-[#fff3d1] [text-shadow:0px_4px_4px_#00000040]'
  return (
    <div ref={ref} role="menu" className="anim-card-pop absolute right-0 top-[52px] z-50 flex w-[228px] flex-col border-3 border-[#151320] bg-[#2c293e] px-[30px] pb-[34px] pt-[26px] shadow-[0px_4px_4px_0px_#00000040]">
      <p className={`font-inter-bold text-[17.163px] leading-[23.17px] ${text}`}>{title}</p>
      <Rule />
      {big.length > 0 && (
        <div className="flex flex-col gap-[11px] pb-[20px]">
          {big.map((i) => (
            <button key={i.label} role="menuitem" type="button" onClick={() => onPick(i)} className={`font-inter-regular cursor-pointer whitespace-nowrap text-left text-[17.163px] leading-[23.17px] transition-[color,transform] hover:translate-x-1 hover:text-[#ffb545] ${text} ${i.mobile ? 'md:hidden' : ''}`}>
              {i.label}
            </button>
          ))}
        </div>
      )}
      <div className={`flex flex-col gap-[9px] ${big.length ? 'mt-[60px]' : ''}`}>
        {small.map((i) => (
          <button key={i.label} role="menuitem" type="button" onClick={() => onPick(i)} className={`cursor-pointer text-left text-[10.692px] leading-[14.434px] transition-colors hover:text-[#ffb545] ${text} ${i.action === 'logout' ? 'font-inter-bold' : 'font-inter-regular'}`}>
            {i.label === 'About Gradey' ? (
              <>
                About <span className="font-inter-bold">Gradey</span>
              </>
            ) : (
              i.label
            )}
          </button>
        ))}
      </div>
      <Rule />
    </div>
  )
}

export default function Nav({ onNavigate, onLogout }: { onNavigate: (p: Page) => void; onLogout: () => void }) {
  const { data, page } = useUser()
  const shown = useCountUp(data.exp)
  const s = stats(data.exp)
  const [open, setOpen] = useState<'more' | 'avatar' | null>(null)
  const pick = (i: Item) => {
    setOpen(null)
    if (i.action === 'logout') onLogout()
    else if (i.page) onNavigate(i.page)
  }
  const pendingInvites = data.incoming.length

  return (
    <header className="sticky top-0 z-40 flex h-[96px] shrink-0 items-center justify-between gap-3 bg-[#fff3d1] px-4 shadow-[0_2px_0_#5e422a22] md:px-[64px]">
      <button type="button" onClick={() => onNavigate('home')} aria-label="Gradey home" className="relative h-[40px] w-[136px] shrink-0 cursor-pointer rounded-[8px] opacity-85 transition-transform duration-150 active:scale-95 sm:h-[52.749px] sm:w-[178.985px]">
        <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px]">
          <img alt="Gradey" className="absolute left-[-67.41%] top-[-183.39%] h-[489.86%] w-[256.65%] max-w-none" src="/assets/87517.png" />
        </span>
      </button>

      <nav className="flex items-center gap-2 md:gap-[16px]">
        <div key={data.exp} className="anim-counter-pop hidden h-[40px] items-center gap-1.5 rounded-[8px] border-2 border-[#5e422a] bg-white/60 pl-1.5 pr-3 sm:flex" aria-live="polite" title={`Level ${s.level} · ${s.into}/${s.need} EXP to next level`}>
          <img alt="" src="/assets/d70eb.svg" className="h-[24px] w-[25px]" />
          <span className="font-inter-bold text-[15px] tabular-nums text-[#286947]">
            Lv {s.level} · {shown} EXP
          </span>
        </div>
        <PressButton className="hidden w-[104px] lg:flex" active={page === 'home'} onClick={() => onNavigate('home')}>
          <span className="font-inter-semibold text-[15px] leading-[22.5px] text-[#2c293e]">Home</span>
        </PressButton>
        <PressButton className="bg-[#2c293e]" active={page === 'journey'} onClick={() => onNavigate('journey')}>
          <span className="font-inter-medium whitespace-nowrap text-[16px] leading-[1.5] text-white">Gradey Journey</span>
        </PressButton>
        <PressButton className="hidden bg-[#ffe4a0] md:flex" active={page === 'profile'} onClick={() => onNavigate('profile')}>
          <span className="font-inter-medium text-[16px] leading-[1.5] text-[#2c293e]">Profile</span>
        </PressButton>
        <PressButton className="hidden bg-[#ffe4a0] md:flex" active={page === 'grades'} onClick={() => onNavigate('grades')}>
          <span className="font-inter-medium text-[16px] leading-[1.5] text-[#2c293e]">Grades</span>
        </PressButton>
        <div className="relative">
          <PressButton className="bg-[#ffe4a0]" label="More options" expanded={open === 'more'} onClick={() => setOpen(open === 'more' ? null : 'more')}>
            <img alt="" className="block size-[24px]" src="/assets/092ee.svg" />
            {pendingInvites > 0 && <span className="absolute -right-1 -top-1 size-[10px] rounded-full bg-[#f77d31]" />}
          </PressButton>
          {open === 'more' && <Menu items={MORE} onPick={pick} onClose={() => setOpen(null)} />}
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label="Account menu"
            aria-expanded={open === 'avatar'}
            onClick={() => setOpen(open === 'avatar' ? null : 'avatar')}
            className="ml-1 flex cursor-pointer items-center gap-[8px] transition-transform duration-150 active:scale-95 md:ml-[8px]"
          >
            <AvatarBubble avatar={data.profile.avatar} />
            <img alt="" className={`hidden size-[24px] transition-transform sm:block ${open === 'avatar' ? 'rotate-180' : ''}`} src="/assets/a3caa.svg" />
          </button>
          {open === 'avatar' && (
            <Menu
              title="Account"
              items={[
                { label: 'About Gradey', page: 'about', small: true },
                { label: 'Log Out', action: 'logout', small: true },
              ]}
              onPick={pick}
              onClose={() => setOpen(null)}
            />
          )}
        </div>
      </nav>
    </header>
  )
}
