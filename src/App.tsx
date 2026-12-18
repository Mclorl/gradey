import { useCallback, useEffect, useRef, useState } from 'react'
import CloudCurtain, { CLOUD_MS } from './components/CloudCurtain'
import LoadingScreen from './components/LoadingScreen'
import LogoutModal from './components/LogoutModal'
import Nav from './components/Nav'
import { Toast } from './components/ui'
import { AppProvider, LOADING_MS, useApp } from './lib/AppContext'
import { LocaleProvider, normalizeLanguage, useTranslation } from './lib/i18n'
import type { Page } from './lib/types'
import About from './pages/About'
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

const HOLD_MS = 380

export default function App() {
  return (
    <LocaleProvider>
      <AppProvider>
        <Shell />
      </AppProvider>
    </LocaleProvider>
  )
}

function Shell() {
  const { account, data, page, go, signOut, toastMsg, loading } = useApp()
  const { setLanguage } = useTranslation()
  const savedLanguage = data?.settings.language
  useEffect(() => {
    if (savedLanguage) setLanguage(normalizeLanguage(savedLanguage))
  }, [savedLanguage, setLanguage])
  const [curtain, setCurtain] = useState(false)
  const [logout, setLogout] = useState(false)
  const busy = useRef(false)
  const clouds = data?.settings.cloudTransitions ?? true

  /** Close clouds → run `mid` while hidden → open clouds → run `after`. */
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

  const navigate = (p: Page) => {
    if (p === page && p !== 'journey') return
    if (p === 'journey' || page === 'journey') withClouds(() => go(p))
    else go(p)
  }

  // Optional hotkeys (Settings › General): N = new task on Home, G = Grades.
  useEffect(() => {
    if (!data?.settings.keyboardShortcuts) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const k = e.key.toLowerCase()
      if (k === 'g') navigate('grades')
      if (k === 'n') {
        sessionStorage.setItem('gradey:openAddTask', '1')
        if (page === 'home') window.dispatchEvent(new Event('gradey:add-task'))
        else navigate('home')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Opening reveal when the app loads straight into the journey.
  useEffect(() => {
    if (page === 'journey' && clouds) {
      setCurtain(true)
      busy.current = true
      const t = setTimeout(() => {
        setCurtain(false)
        setTimeout(() => (busy.current = false), CLOUD_MS)
      }, 500)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  let body: React.ReactNode
  if (!account || !data) body = page === 'auth' ? <Auth /> : <Landing />
  else if (!data.profile.classId || page === 'class') body = <ClassSelect />
  else {
    const pages: Record<Exclude<Page, 'landing' | 'auth' | 'class' | 'journey'>, React.ReactNode> = {
      home: <Home onNavigate={navigate} />,
      profile: <Profile onNavigate={navigate} />,
      grades: <Grades />,
      settings: <Settings />,
      manage: <ManageSubjects />,
      customize: <Customize />,
      friends: <Friends />,
      help: <Help />,
      about: <About />,
    }
    body = (
      <div className={page === 'journey' ? 'flex h-dvh w-full flex-col overflow-hidden bg-[#fffbf2]' : 'min-h-dvh w-full bg-gradient-to-b from-[#fffbf2] via-[#fff1d3] to-[#f6deb6]'}>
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
      <CloudCurtain closed={curtain} />
      {loading && <LoadingScreen duration={LOADING_MS} leaving={loading === 'leaving'} />}
      <Toast msg={toastMsg} />
    </>
  )
}
