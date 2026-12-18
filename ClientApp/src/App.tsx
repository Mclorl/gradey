import { useCallback, useEffect, useRef, useState } from 'react'
import CloudCurtain, { CLOUD_MS } from './components/CloudCurtain'
import LoadingScreen from './components/LoadingScreen'
import LogoutModal from './components/LogoutModal'
import Nav from './components/Nav'
import { Toast } from './components/ui'
import { AppProvider, LOADING_MS, useApp } from './lib/AppContext'
import { today } from './lib/db'
import { achievements, daysUntil, streak, subjectGrade } from './lib/game'
import { LocaleProvider, normalizeLanguage, useTranslation } from './lib/i18n'
import { PomodoroProvider, usePomodoro } from './lib/PomodoroContext'
import type { MvcBootstrap, Page } from './lib/types'
import TimerModal from './modals/TimerModal'
import About from './pages/About'
import Achievements from './pages/Achievements'
import Auth from './pages/Auth'
import ClassSelect from './pages/ClassSelect'
import Customize from './pages/Customize'
import Friends from './pages/Friends'
import Grades from './pages/Grades'
import Help from './pages/Help'
import Home from './pages/Home'
import Journey from './pages/Journey'
import Landing from './pages/Landing'
import ManageSubjects from './pages/ManageSubjects'
import Profile from './pages/Profile'
import Settings from './pages/Settings'

const HOLD_MS = 240

export default function App({ bootstrap }: { bootstrap: MvcBootstrap }) {
  // Dedicated /Loading route support (Var1 / Var2)
  if (bootstrap.initialPage === 'loading') {
    return <StandaloneLoading bootstrap={bootstrap} />
  }

  return (
    <LocaleProvider language={bootstrap.language}>
      <AppProvider bootstrap={bootstrap}>
        <PomodoroProvider>
          <Shell />
        </PomodoroProvider>
      </AppProvider>
    </LocaleProvider>
  )
}

function StandaloneLoading({ bootstrap }: { bootstrap: MvcBootstrap }) {
  const duration = bootstrap.durationMs ?? 2000
  const target = bootstrap.redirectTo || '/Home'
  useEffect(() => {
    const t = window.setTimeout(() => {
      window.location.href = target
    }, duration)
    return () => clearTimeout(t)
  }, [duration, target])
  return <LoadingScreen duration={duration} leaving={false} forcedVariant={bootstrap.forcedVariant} />
}

function Shell() {
  const { account, data, page, go, signOut, toast, toastMsg, loading } = useApp()
  const { setLanguage } = useTranslation()
  const pomo = usePomodoro()
  const [curtain, setCurtain] = useState(false)
  const [logout, setLogout] = useState(false)
  const busy = useRef(false)
  const clouds = data?.settings.cloudTransitions ?? true

  // The saved preference is the source of truth after login; the cookie only
  // covers the first paint before user data hydrates.
  const savedLanguage = data?.settings.language
  useEffect(() => {
    if (savedLanguage) setLanguage(normalizeLanguage(savedLanguage))
  }, [savedLanguage, setLanguage])

  // Respect each notification toggle before showing anything (once per day).
  useEffect(() => {
    if (!account || !data) return
    const st = data.settings
    const key = `gradey:notified:${today()}`
    try {
      if (sessionStorage.getItem(key)) return
    } catch {
      return
    }
    const fire = (title: string, body: string) => {
      try {
        sessionStorage.setItem(key, '1')
      } catch {
        /* ignore */
      }
      if (st.desktopNotifications && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body })
          return
        } catch {
          /* fall back to the in-app toast */
        }
      }
      toast(body)
    }

    const open = data.todos.filter((t) => !t.done)
    const dueSoon = open.filter((t) => {
      const days = daysUntil(t.deadline)
      return days >= 0 && days <= 2
    })
    const exams = open.filter((t) => /exam|quiz|test/i.test(t.title) && daysUntil(t.deadline) >= 0 && daysUntil(t.deadline) <= 3)
    const low = data.subjects.filter((s) => {
      const grade = subjectGrade(s)
      return grade != null && grade < st.passingGrade
    })
    const currentStreak = streak(data.heatmap)
    const unclaimed = achievements(data).filter((a) => a.earned && !a.claimed)

    if (st.notifyDeadline && dueSoon.length) {
      fire('Deadline reminder', `${dueSoon.length} task${dueSoon.length > 1 ? 's' : ''} due soon.`)
    } else if (st.notifyExam && exams.length) {
      fire('Exam reminder', `${exams.length} exam${exams.length > 1 ? 's' : ''} coming up.`)
    } else if (st.notifyLowGrade && low.length) {
      fire('Low-grade alert', `${low[0].name} is below your passing grade.`)
    } else if (st.notifyAchievements && unclaimed.length) {
      fire('Achievement unlocked', `${unclaimed[0].name} is ready to claim.`)
    } else if (st.streakReminders && currentStreak > 0 && !data.heatmap[today()]) {
      fire('Streak reminder', `Your ${currentStreak}-day streak is at risk. Finish a quest today.`)
    }
  }, [account, data, toast])

  const withClouds = useCallback(
    (mid: () => void, after?: () => void) => {
      if (busy.current) return
      if (!clouds) {
        mid()
        after?.()
        return
      }
      busy.current = true
      setCurtain(true)
      setTimeout(() => {
        mid()
        setTimeout(() => {
          setCurtain(false)
          setTimeout(() => {
            busy.current = false
            after?.()
          }, CLOUD_MS)
        }, HOLD_MS)
      }, CLOUD_MS)
    },
    [clouds],
  )

  const navigate = useCallback(
    (p: Page) => {
      if (p === page) return
      if (p === 'journey' || page === 'journey') withClouds(() => go(p))
      else go(p)
    },
    [page, withClouds, go],
  )

  useEffect(() => {
    if (!data?.settings.keyboardShortcuts) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const k = e.key.toLowerCase()
      if (k === 'g') navigate('grades')
      if (k === 'p') pomo.openStandalone()
      if (k === 'n') {
        sessionStorage.setItem('gradey:openAddTask', '1')
        if (page === 'home') window.dispatchEvent(new Event('gradey:add-task'))
        else navigate('home')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [data?.settings.keyboardShortcuts, navigate, page, pomo])

  let body: React.ReactNode
  if (page === 'landing') {
    body = <Landing />
  } else if (!account || !data) {
    body = page === 'auth' ? <Auth /> : <Landing />
  } else if (!data.profile.classId || page === 'class') {
    body = <ClassSelect />
  } else {
    const pages: Record<Exclude<Page, 'landing' | 'auth' | 'class' | 'journey'>, React.ReactNode> = {
      home: <Home onNavigate={navigate} />,
      profile: <Profile onNavigate={navigate} />,
      achievements: <Achievements />,
      grades: <Grades />,
      settings: <Settings />,
      manage: <ManageSubjects />,
      customize: <Customize />,
      friends: <Friends />,
      help: <Help />,
      about: <About />,
    }

    body = (
      <div
        className={
          page === 'journey'
            ? 'flex h-dvh w-full flex-col overflow-hidden bg-[#fffbf2]'
            : 'min-h-dvh w-full bg-gradient-to-b from-[#fffbf2] via-[#fff2d6] to-[#f7e2bc]'
        }
      >
        <Nav onNavigate={navigate} onLogout={() => setLogout(true)} />
        {page === 'journey' ? <Journey withClouds={withClouds} /> : (pages[page as keyof typeof pages] ?? pages.home)}
      </div>
    )
  }

  return (
    <>
      {body}
      {logout && (
        <LogoutModal
          onCancel={() => setLogout(false)}
          onConfirm={() => {
            setLogout(false)
            signOut()
          }}
        />
      )}
      {account && data && <TimerModal />}
      <CloudCurtain closed={curtain} />
      {loading && <LoadingScreen duration={LOADING_MS} leaving={loading === 'leaving'} />}
      <Toast msg={toastMsg} />
    </>
  )
}
