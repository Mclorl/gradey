import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import CloudCurtain, { CLOUD_MS } from './components/CloudCurtain'
import LoadingScreen from './components/LoadingScreen'
import LogoutModal from './components/LogoutModal'
import Nav from './components/Nav'
import { NoticeToast, Toast } from './components/ui'
import { achievements } from './lib/game'
import { AppProvider, LOADING_MS, useApp } from './lib/AppContext'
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
    <AppProvider bootstrap={bootstrap}>
      <PomodoroProvider>
        <Shell />
      </PomodoroProvider>
    </AppProvider>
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
  const { account, data, allData, archive, selectSemester, page, go, signOut, toastMsg, loading, sessionExpired, reauthenticate, update } = useApp()
  const pomo = usePomodoro()
  const [achNotice, setAchNotice] = useState<string | null>(null)
  const [curtain, setCurtain] = useState(false)
  const [logout, setLogout] = useState(false)
  const busy = useRef(false)
  const clouds = data?.settings.cloudTransitions ?? true

  // pending achievement notice (global, bottom-right)
  useEffect(() => {
    if (!allData || achNotice) return
    const next = achievements(allData).find((a) => a.earned && !a.claimed && !(allData.seenAchievementUnlocks ?? []).includes(a.id))
    if (next) setAchNotice(next.id)
  }, [allData, achNotice])

  // Dismiss the notice if the achievement was claimed or seen elsewhere.
  useEffect(() => {
    if (!allData || !achNotice) return
    const a = achievements(allData).find((x) => x.id === achNotice)
    if (!a || a.claimed || (allData.seenAchievementUnlocks ?? []).includes(a.id)) setAchNotice(null)
  }, [allData, achNotice])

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
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input:not([type="checkbox"]), textarea, select, [contenteditable="true"], [role="dialog"]')) return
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
      <div className={`app-shell ${page === 'journey' ? 'app-shell-journey' : ''}`}>
        <Nav onNavigate={navigate} onLogout={() => setLogout(true)} />
        {archive && (
          <div className="archive-bar">
            <span>Archived: {archive.label}</span>
            <button type="button" className="btn btn-link p-0" onClick={() => selectSemester(null)}>
              Back to current semester
            </button>
          </div>
        )}
        {/* Each semester gets fresh pages, so a filter or an open level never carries over to another one. */}
        <Fragment key={archive?.id ?? 'current'}>
          {page === 'journey' ? <Journey withClouds={withClouds} /> : (pages[page as keyof typeof pages] ?? pages.home)}
        </Fragment>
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
      {account && data && sessionExpired && (
        <div
          role="alert"
          className="alert alert-danger position-fixed bottom-0 start-0 m-3 shadow-lg"
          style={{ zIndex: 1090, maxWidth: 420 }}
        >
          <p className="small fw-semibold mb-3">
            Your login expired. Your latest changes are saved on this device only — sign in again to sync them.
          </p>
          <button
            type="button"
            onClick={reauthenticate}
            className="btn btn-dark btn-sm"
          >
            Sign in again
          </button>
        </div>
      )}
      {account && data && <TimerModal />}
      <CloudCurtain closed={curtain} />
      {loading && <LoadingScreen duration={LOADING_MS} leaving={loading === 'leaving'} />}
      {achNotice && data && (() => {
        const a = achievements(data).find((x) => x.id === achNotice)
        if (!a || a.claimed || (data.seenAchievementUnlocks ?? []).includes(a.id)) return null
        return (
          <NoticeToast
            title="Achievement completed!"
            body={`${a.name} is ready to claim.`}
            onClick={() => { update((d) => { const l = d.seenAchievementUnlocks ?? (d.seenAchievementUnlocks = []); if (!l.includes(a.id)) l.push(a.id) }); setAchNotice(null); go('achievements') }}
            onClose={() => { update((d) => { const l = d.seenAchievementUnlocks ?? (d.seenAchievementUnlocks = []); if (!l.includes(a.id)) l.push(a.id) }); setAchNotice(null) }}
          />
        )
      })()}
      <Toast msg={toastMsg} />
    </>
  )
}
