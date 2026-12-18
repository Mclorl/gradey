import { useEffect, useRef, useState } from 'react'
import { useUser } from '../lib/AppContext'
import { stats } from '../lib/game'
import { useTranslation } from '../lib/i18n'
import { PHASE_META, usePomodoro } from '../lib/PomodoroContext'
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
      const p = Math.min(1, (t - start) / 700)
      setValue(Math.round(a + (target - a) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return value
}

function NavButton({
  className = '',
  onClick,
  children,
  label,
  active,
  expanded,
}: {
  className?: string
  onClick?: () => void
  children: React.ReactNode
  label?: string
  active?: boolean
  expanded?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      aria-expanded={expanded}
      onClick={onClick}
      className={`relative flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl px-4 text-[14.5px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] ${className}`}
    >
      {children}
      {active && <span className="anim-tab-line absolute -bottom-2.5 left-1/2 h-[3px] w-9 rounded-full bg-[#f77d31]" />}
    </button>
  )
}

type MenuItem = { label: string; page?: Page; action?: 'logout' | 'pomodoro'; mobileOnly?: boolean; secondary?: boolean; badge?: number }

function DropdownMenu({
  items,
  onPick,
  onClose,
  title,
  currentPage,
}: {
  items: MenuItem[]
  onPick: (i: MenuItem) => void
  onClose: () => void
  title: string
  currentPage: Page
}) {
  const { t } = useTranslation()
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

  const primary = items.filter((i) => !i.secondary)
  const secondary = items.filter((i) => i.secondary)

  return (
    <div
      ref={ref}
      role="menu"
      className="anim-dropdown-in origin-top-right absolute right-0 top-[52px] z-50 flex w-[236px] flex-col rounded-2xl border border-[#151320] bg-[#2c293e]/98 p-3 text-[#fff3d1] shadow-[0_24px_48px_-10px_rgba(21,19,32,0.52)] backdrop-blur-md"
    >
      <p className="px-2.5 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#e7cf98]/75">{t(title)}</p>
      <div className="h-px bg-white/12" />
      {primary.length > 0 && (
        <div className="flex flex-col gap-0.5 py-2">
          {primary.map((i) => {
            const isCurrent = i.page === currentPage
            return (
              <button
                key={i.label}
                role="menuitem"
                type="button"
                onClick={() => onPick(i)}
                className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-[14.5px] font-medium transition-all duration-150 hover:translate-x-0.5 ${
                  isCurrent ? 'bg-white/12 text-[#ffb545]' : 'text-[#fff3d1] hover:bg-white/8 hover:text-[#ffb545]'
                } ${i.mobileOnly ? 'md:hidden' : ''}`}
              >
                <span>{t(i.label)}</span>
                {i.badge ? (
                  <span className="rounded-full bg-[#f77d31] px-2 py-0.5 text-[11px] font-bold text-white">{i.badge}</span>
                ) : null}
              </button>
            )
          })}
        </div>
      )}
      {secondary.length > 0 && (
        <>
          <div className="h-px bg-white/12" />
          <div className="flex flex-col gap-0.5 pt-2">
            {secondary.map((i) => (
              <button
                key={i.label}
                role="menuitem"
                type="button"
                onClick={() => onPick(i)}
                className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-white/8 ${
                  i.action === 'logout'
                    ? 'font-semibold text-[#ffae99] hover:text-[#ffd3c7]'
                    : 'font-medium text-[#e9d9b2] hover:text-[#ffb545]'
                }`}
              >
                {t(i.label)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function Nav({
  onNavigate,
  onLogout,
}: {
  onNavigate: (p: Page) => void
  onLogout: () => void
}) {
  const { data, page } = useUser()
  const { t } = useTranslation()
  const pomo = usePomodoro()
  const shown = useCountUp(data.exp)
  const s = stats(data.exp)
  const [open, setOpen] = useState<'more' | 'avatar' | null>(null)

  const pendingInvites = data.incoming.length
  const pomoMm = String(Math.floor(pomo.left / 60)).padStart(2, '0')
  const pomoSs = String(pomo.left % 60).padStart(2, '0')
  const pomoMeta = PHASE_META[pomo.phase]

  const moreItems: MenuItem[] = [
    { label: 'Home', page: 'home', mobileOnly: true },
    { label: 'Pomodoro Timer', action: 'pomodoro', mobileOnly: true },
    { label: 'Profile', page: 'profile', mobileOnly: true },
    { label: 'Grades', page: 'grades', mobileOnly: true },
    { label: 'Achievements', page: 'achievements' },
    { label: 'Manage subjects', page: 'manage' },
    { label: 'Customize character', page: 'customize' },
    { label: 'Friends & Leaderboard', page: 'friends', badge: pendingInvites },
    { label: 'Settings', page: 'settings' },
    { label: 'Help & Support', page: 'help', secondary: true },
    { label: 'About Gradey', page: 'about', secondary: true },
    { label: 'Log Out', action: 'logout', secondary: true },
  ]

  const accountItems: MenuItem[] = [
    { label: 'View Profile', page: 'profile' },
    { label: 'Customize character', page: 'customize' },
    { label: 'Settings', page: 'settings' },
    { label: 'About Gradey', page: 'about', secondary: true },
    { label: 'Log Out', action: 'logout', secondary: true },
  ]

  const pick = (i: MenuItem) => {
    setOpen(null)
    if (i.action === 'logout') onLogout()
    else if (i.action === 'pomodoro') pomo.openStandalone()
    else if (i.page) onNavigate(i.page)
  }

  return (
    <header className="sticky top-0 z-40 flex h-[78px] shrink-0 items-center justify-between gap-3 border-b border-[#e8d3a8]/90 bg-[#fff3d1]/92 px-4 shadow-[0_4px_20px_-14px_rgba(94,66,42,0.28)] backdrop-blur-md sm:px-8 lg:px-12">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        aria-label="Gradey home"
        className="flex shrink-0 cursor-pointer items-center transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98]"
      >
        <img src="/images/brand/gradey-wordmark.png" alt="Gradey" className="h-9 w-auto object-contain sm:h-11" />
      </button>

      <nav className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          key={data.exp}
          className="anim-counter-pop hidden h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#cfa864] bg-white/80 pl-2 pr-3.5 transition-colors hover:bg-white sm:flex"
          aria-live="polite"
          title={`Level ${s.level} · ${s.into}/${s.need} EXP to next level`}
        >
          <img alt="" src="/assets/d70eb.svg" className="size-5" />
          <span className="text-[13.5px] font-bold tabular-nums text-[#286947]">
            Lv {s.level} · {shown} EXP
          </span>
        </button>

        <NavButton
          className="hidden text-[#2c293e] hover:bg-[#ffe7ae]/65 lg:flex"
          active={page === 'home'}
          onClick={() => onNavigate('home')}
        >
          {t('Home')}
        </NavButton>

        <NavButton
          className="bg-[#2c293e] text-white shadow-[0_2px_8px_rgba(44,41,62,0.18)] hover:bg-[#383450]"
          active={page === 'journey'}
          onClick={() => onNavigate('journey')}
        >
          <span className="whitespace-nowrap">{t('Gradey Journey')}</span>
        </NavButton>

        <NavButton
          className="hidden bg-[#ffe4a0] text-[#2c293e] hover:bg-[#ffdc85] md:flex"
          active={page === 'profile' || page === 'achievements'}
          onClick={() => onNavigate('profile')}
        >
          {t('Profile')}
        </NavButton>

        <NavButton
          className="hidden bg-[#ffe4a0] text-[#2c293e] hover:bg-[#ffdc85] md:flex"
          active={page === 'grades' || page === 'manage'}
          onClick={() => onNavigate('grades')}
        >
          {t('Grades')}
        </NavButton>

        <button
          type="button"
          title={
            pomo.hasActiveSession
              ? `${pomoMeta.label} · Round ${pomo.currentRound}${pomo.targetRounds ? ` of ${pomo.targetRounds}` : ' (∞)'}`
              : 'Open Pomodoro Timer'
          }
          aria-label={pomo.hasActiveSession ? `${pomoMeta.label} ${pomoMm}:${pomoSs} — click to open timer` : 'Open Pomodoro Timer'}
          onClick={pomo.openStandalone}
          className={`relative h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 text-[13.5px] font-semibold transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] ${
            pomo.hasActiveSession
              ? pomo.finished
                ? 'flex border border-[#c48b2d] bg-[#ffb545] text-[#2c293e] shadow-[0_4px_14px_-4px_rgba(196,139,45,0.45)]'
                : pomo.running
                  ? 'flex border border-[#2c293e] bg-[#2c293e] text-[#fffbf2] shadow-[0_4px_14px_-4px_rgba(44,41,62,0.32)]'
                  : 'flex border border-[#cfa864] bg-[#fff5d8] text-[#2c293e]'
              : 'hidden border border-[#e3c27d] bg-[#fffaf0] text-[#2c293e] hover:bg-white md:flex'
          }`}
        >
          {pomo.hasActiveSession ? (
            <>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke={pomo.running && !pomo.finished ? '#ffd470' : '#d97706'}
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 1.5" />
                <path d="M9 2h6" />
              </svg>
              <span className="whitespace-nowrap tabular-nums">
                {pomo.finished
                  ? `${pomoMeta.shortLabel} Done`
                  : pomo.phase === 'focus'
                    ? `${pomoMm}:${pomoSs}`
                    : `${pomoMeta.shortLabel} ${pomoMm}:${pomoSs}`}
              </span>
            </>
          ) : (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 1.5" />
                <path d="M9 2h6" />
              </svg>
              <span>{t('Pomodoro')}</span>
            </>
          )}
        </button>

        <div className="relative">
          <NavButton
            className="bg-[#ffe4a0] !px-2.5 text-[#2c293e] hover:bg-[#ffdc85]"
            label="More options"
            expanded={open === 'more'}
            onClick={() => setOpen(open === 'more' ? null : 'more')}
          >
            <img alt="" className="block size-5" src="/assets/092ee.svg" />
            {pendingInvites > 0 && (
              <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-[#f77d31] ring-2 ring-[#fff3d1]" />
            )}
          </NavButton>
          {open === 'more' && (
            <DropdownMenu title="More Options" items={moreItems} onPick={pick} onClose={() => setOpen(null)} currentPage={page} />
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-label="Account menu"
            aria-expanded={open === 'avatar'}
            onClick={() => setOpen(open === 'avatar' ? null : 'avatar')}
            className="ml-0.5 flex cursor-pointer items-center gap-1.5 rounded-full p-0.5 transition-transform active:scale-95"
          >
            <AvatarBubble avatar={data.profile.avatar} size={38} />
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#2c293e"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`hidden transition-transform sm:block ${open === 'avatar' ? 'rotate-180' : ''}`}
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
          {open === 'avatar' && (
            <DropdownMenu title="Account" items={accountItems} onPick={pick} onClose={() => setOpen(null)} currentPage={page} />
          )}
        </div>
      </nav>
    </header>
  )
}
