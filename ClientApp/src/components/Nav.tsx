import { useEffect, useRef, useState } from 'react'
import { useUser } from '../lib/AppContext'
import { achievements, COSMETIC_UNLOCKS, cosmeticKey, isCosmeticUnlocked, stats } from '../lib/game'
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
      className={`btn nav-btn ${className}`}
    >
      {children}
    </button>
  )
}

type MenuItem = {
  label: string
  page?: Page
  action?: 'logout' | 'pomodoro'
  /** Breakpoint from which the navbar shows its own button for this item. */
  hideFrom?: 'md' | 'lg' | 'xl'
  secondary?: boolean
  badge?: number
}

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
      data-bs-theme="dark"
      data-bs-popper="static"
      className="dropdown-menu dropdown-menu-end show anim-dropdown-in"
    >
      <p className="dropdown-header eyebrow">{title}</p>
      <hr className="dropdown-divider" />
      {primary.map((i) => (
        <button
          key={i.label}
          role="menuitem"
          type="button"
          onClick={() => onPick(i)}
          className={`dropdown-item d-flex align-items-center justify-content-between ${
            i.page === currentPage ? 'active' : ''
          } ${i.hideFrom ? `d-${i.hideFrom}-none` : ''}`}
        >
          <span>{i.label}</span>
          {i.badge ? <span className="badge rounded-pill menu-badge">{i.badge}</span> : null}
        </button>
      ))}
      {secondary.length > 0 && (
        <>
          <hr className="dropdown-divider" />
          {secondary.map((i) => (
            <button
              key={i.label}
              role="menuitem"
              type="button"
              onClick={() => onPick(i)}
              className={`dropdown-item small ${i.action === 'logout' ? 'text-danger-emphasis' : 'text-body-secondary'}`}
            >
              {i.label}
            </button>
          ))}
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
  const pomo = usePomodoro()
  const shown = useCountUp(data.exp)
  const s = stats(data.exp)
  const [open, setOpen] = useState<'more' | 'avatar' | null>(null)

  const pendingInvites = data.incoming.length
  const claimableAchievements = achievements(data).filter((a) => a.earned && !a.claimed).length
  const seenCos = new Set((data as any).seenCosmetics ?? [])
  const newCosmetics = COSMETIC_UNLOCKS.filter((u) => isCosmeticUnlocked(data, u.kind, u.index) && !seenCos.has(cosmeticKey(u.kind, u.index))).length
  const moreDot = pendingInvites > 0 || claimableAchievements > 0 || newCosmetics > 0
  const pomoMm = String(Math.floor(pomo.left / 60)).padStart(2, '0')
  const pomoSs = String(pomo.left % 60).padStart(2, '0')
  const pomoMeta = PHASE_META[pomo.phase]

  const moreItems: MenuItem[] = [
    { label: 'Home', page: 'home', hideFrom: 'xl' },
    { label: 'Pomodoro Timer', action: 'pomodoro', hideFrom: 'lg' },
    { label: 'Profile', page: 'profile', hideFrom: 'md' },
    { label: 'Grades', page: 'grades', hideFrom: 'md' },
    { label: 'Achievements', page: 'achievements', badge: claimableAchievements },
    { label: 'Manage subjects', page: 'manage' },
    { label: 'Customize character', page: 'customize', badge: newCosmetics },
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
    <header className="navbar app-navbar sticky-top flex-nowrap gap-2 px-3 px-sm-4 px-xl-5">
      <button type="button" onClick={() => onNavigate('home')} aria-label="Gradey home" className="navbar-brand btn border-0 p-0 m-0">
        <img
          src="/images/brand/gradey-wordmark.png"
          alt="Gradey"
          className={`app-navbar-logo ${pomo.hasActiveSession ? 'd-none d-sm-block' : ''}`}
        />
        {pomo.hasActiveSession && (
          <img src="/images/brand/gradey-icon.png" alt="Gradey" width={36} height={36} className="d-sm-none" />
        )}
      </button>

      <nav className="d-flex align-items-center gap-2 gap-xl-3">
        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          key={data.exp}
          className={`btn btn-light nav-btn anim-counter-pop align-items-center gap-2 fw-bold text-success d-none ${
            pomo.hasActiveSession ? 'd-lg-flex' : 'd-sm-flex'
          }`}
          aria-live="polite"
          title={`Level ${s.level} · ${s.into}/${s.need} EXP to next level`}
        >
          <img alt="" src="/assets/d70eb.svg" width={20} height={20} />
          <span>
            Lv {s.level}
            <span className="d-none d-lg-inline"> · {shown} EXP</span>
          </span>
        </button>

        <NavButton className="d-none d-xl-block" active={page === 'home'} onClick={() => onNavigate('home')}>
          Home
        </NavButton>

        <NavButton className="btn-dark" active={page === 'journey'} onClick={() => onNavigate('journey')}>
          <span className="d-none d-sm-inline">Gradey </span>Journey
        </NavButton>

        <NavButton
          className="btn-warning d-none d-md-block"
          active={page === 'profile' || page === 'achievements'}
          onClick={() => onNavigate('profile')}
        >
          Profile
        </NavButton>

        <NavButton
          className="btn-warning d-none d-md-block"
          active={page === 'grades' || page === 'manage'}
          onClick={() => onNavigate('grades')}
        >
          Grades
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
          className={`btn nav-btn align-items-center gap-2 ${
            pomo.hasActiveSession
              ? `d-flex ${pomo.finished ? 'btn-primary' : pomo.running ? 'btn-dark' : 'btn-light'}`
              : 'btn-light d-none d-lg-flex'
          }`}
        >
          <svg
            width="15"
            height="15"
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
          {pomo.hasActiveSession ? (
            <span>
              {pomo.finished ? (
                `${pomoMeta.shortLabel} Done`
              ) : (
                <>
                  {pomo.phase !== 'focus' && <span className="d-none d-sm-inline">{pomoMeta.shortLabel} </span>}
                  {pomoMm}:{pomoSs}
                </>
              )}
            </span>
          ) : (
            <span>Pomodoro</span>
          )}
        </button>

        <div className="dropdown">
          <NavButton
            className="btn-warning btn-icon position-relative"
            label="More options"
            expanded={open === 'more'}
            onClick={() => setOpen(open === 'more' ? null : 'more')}
          >
            <img alt="" width={20} height={20} src="/assets/092ee.svg" />
            {moreDot && <span className="nav-dot" />}
          </NavButton>
          {open === 'more' && (
            <DropdownMenu title="More Options" items={moreItems} onPick={pick} onClose={() => setOpen(null)} currentPage={page} />
          )}
        </div>

        <div className="dropdown">
          <button
            type="button"
            aria-label="Account menu"
            aria-expanded={open === 'avatar'}
            onClick={() => setOpen(open === 'avatar' ? null : 'avatar')}
            className="btn border-0 p-0 d-flex align-items-center gap-1 rounded-pill"
          >
            <AvatarBubble avatar={data.profile.avatar} size={38} />
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="chevron d-none d-lg-block"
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
