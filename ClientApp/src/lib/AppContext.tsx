import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, setApiAccount } from './api'
import { setDateFormat, setTimeZone, today } from './dates'
import * as db from './db'
import { setConfirmPrompts } from './game'
import { savedLanguage, setLanguage, tr, type Language } from './i18n'
import { normalizeInitialPage, PAGE_PATHS, pageFromPathname } from './routes'
import { editSemester, findSemester, viewSemester } from './semesters'
import type { Account, Activity, FriendCircle, MvcBootstrap, Page, Semester, UserData } from './types'

export type Mutator = (d: UserData) => void

interface Ctx {
  account: Account | null
  setAccount: (a: Account) => void
  /** The selected semester's data: its subjects, journeys and tasks. */
  data: UserData | null
  /** Data across every semester, for totals such as achievements. */
  allData: UserData | null
  /** The archived semester being viewed, or null for the current one. */
  archive: Semester | null
  selectSemester: (id: string | null) => void
  page: Page
  initialSettingsTab: string | null
  go: (p: Page) => void
  /** Changes the selected semester's data, or another semester's when given (null is the current one). */
  update: (fn: Mutator, semester?: string | null) => void
  /** Sends changes to the server without waiting for the next automatic save. True when none are left. */
  saveNow: () => Promise<boolean>
  setFriends: (circle: FriendCircle) => void
  signUp: (username: string, email: string, password: string) => Promise<string | null>
  signIn: (identifier: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  /** Closes the account on this screen, after it was deleted on the server. */
  leave: () => void
  language: Language
  /** Sets the language of the pages before login. */
  setGuestLanguage: (l: Language) => void
  toast: (msg: string) => void
  toastMsg: { id: number; msg: string } | null
  loading: 'on' | 'leaving' | null
  /** True when the login has ended and recent changes are only on this device. */
  sessionExpired: boolean
  /** Opens the login page and keeps the changes on this device. */
  reauthenticate: () => void
}

export const LOADING_MS = 1200
const SAVE_AFTER_MS = 450
const RETRY_AFTER_MS = 15_000

const AppContext = createContext<Ctx | null>(null)

export function useApp() {
  const c = useContext(AppContext)
  if (!c) throw new Error('useApp outside provider')
  return c
}

export function useUser() {
  const c = useApp()
  return c as Ctx & { account: Account; data: UserData; allData: UserData }
}

export function log(d: UserData, text: string, kind: Activity['kind']) {
  d.activity.unshift({ id: db.uid(), date: new Date().toISOString(), text, kind })
  d.activity = d.activity.slice(0, 200)
  const k = today()
  d.heatmap[k] = (d.heatmap[k] ?? 0) + 1
}

export function grantExp(d: UserData, amount: number, reason: string) {
  d.exp += amount
  d.expLog.push({ date: new Date().toISOString(), amount, reason })
  d.expLog = d.expLog.slice(-300)
}

const SEMESTER_KEY = 'gradey:semester'

/** The newest progress: the server's, unless this device has later changes that never arrived there. */
function newest(account: Account, workspace: UserData): UserData {
  const server = db.withDefaults(workspace)
  const local = db.unsavedOnDevice(account.id)
  if (local && db.stamp(local) > db.stamp(server)) return local
  db.removeFromDevice(account.id)
  return server
}

export function AppProvider({ children, bootstrap }: { children: ReactNode; bootstrap: MvcBootstrap }) {
  const [account, setAccountState] = useState(bootstrap.user)
  const [data, setData] = useState<UserData | null>(() =>
    bootstrap.user && bootstrap.workspace ? newest(bootstrap.user, bootstrap.workspace) : null,
  )
  const [guestLanguage, setGuestLanguage] = useState(savedLanguage)

  const [page, setPage] = useState<Page>(() => {
    if (bootstrap.authMode) sessionStorage.setItem('gradey:authMode', bootstrap.authMode)
    const requested = normalizeInitialPage(bootstrap.initialPage) ?? 'landing'
    if (!data) return requested === 'auth' ? 'auth' : 'landing'
    return requested === 'auth' ? data.settings.startupPage : requested
  })

  const [semesterId, setSemesterId] = useState<string | null>(() => sessionStorage.getItem(SEMESTER_KEY))
  const selectSemester = useCallback((id: string | null) => {
    setSemesterId(id)
    if (id) sessionStorage.setItem(SEMESTER_KEY, id)
    else sessionStorage.removeItem(SEMESTER_KEY)
  }, [])
  const view = useMemo(() => data && viewSemester(data, semesterId), [data, semesterId])
  const archive = data && findSemester(data, semesterId)

  const [toastMsg, setToast] = useState<{ id: number; msg: string } | null>(null)
  const [loading, setLoading] = useState<'on' | 'leaving' | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)
  const toast = useCallback((msg: string) => setToast({ id: Date.now(), msg }), [])
  const dataRef = useRef(data)
  dataRef.current = data
  const accountRef = useRef(account)
  accountRef.current = account
  setApiAccount(account?.id ?? null)

  const language = data?.settings.language ?? guestLanguage
  setLanguage(language)
  setTimeZone(data?.settings.timeZone ?? '')
  setDateFormat(data?.settings.dateFormat ?? 'mdy-short')
  setConfirmPrompts(data?.settings.confirmPrompts ?? true)

  /* ---------- Saving ---------- */

  const saveTimer = useRef(0)
  const saving = useRef<Promise<unknown> | null>(null)
  const offline = useRef(false)
  /** Stamp of the version the server has. */
  const saved = useRef(bootstrap.workspace ? db.stamp(bootstrap.workspace) : 0)

  const saveNow = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(saveTimer.current)
    // One save at a time, so an older one can't finish last.
    while (saving.current) await saving.current
    const id = accountRef.current?.id
    const progress = dataRef.current
    if (!id || !progress || db.stamp(progress) === saved.current) return true

    const request = api('PUT', '/api/state', progress)
    saving.current = request
    const res = await request
    saving.current = null

    if (res.ok) {
      saved.current = db.stamp(progress)
      db.removeFromDevice(id, saved.current)
      setSessionExpired(false)
      offline.current = false
      return true
    }
    if (res.status === 401) setSessionExpired(true)
    else if (res.status === 400) toast(res.error)
    else {
      if (!offline.current) toast(tr('Can’t reach the server. Your changes are kept on this device and will be saved later.'))
      offline.current = true
      saveTimer.current = window.setTimeout(saveNow, RETRY_AFTER_MS)
    }
    return false
  }, [toast])

  // Send anything this device still had when the page opened, and again when the connection returns.
  useEffect(() => {
    saveNow()
    window.addEventListener('online', saveNow)
    return () => {
      window.removeEventListener('online', saveNow)
      window.clearTimeout(saveTimer.current)
    }
  }, [saveNow])

  const update = useCallback(
    (fn: Mutator, semester: string | null = semesterId) => {
      const id = accountRef.current?.id
      if (!id || !dataRef.current) return
      const next = editSemester(structuredClone(dataRef.current), semester, fn)
      next.lastActive = new Date().toISOString()
      db.keepOnDevice(id, next)
      dataRef.current = next
      setData(next)
      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(saveNow, SAVE_AFTER_MS)
    },
    [semesterId, saveNow],
  )

  // Follow changes made in another tab.
  useEffect(() => {
    const onStorage = () => {
      const id = accountRef.current?.id
      const other = id ? db.unsavedOnDevice(id) : null
      if (other && dataRef.current && db.stamp(other) > db.stamp(dataRef.current)) setData(other)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /* ---------- Pages ---------- */

  // Keep the address bar on the page that is open.
  useEffect(() => {
    const current = window.location.pathname.replace(/\/+$/, '') || '/'
    if (page === 'auth' && current.toLowerCase().startsWith('/auth/')) return
    if (current.toLowerCase() !== PAGE_PATHS[page].toLowerCase()) window.history.pushState({ page }, '', PAGE_PATHS[page])
  }, [page])

  useEffect(() => {
    const onPop = () => {
      const p = pageFromPathname(window.location.pathname)
      if (p) setPage(accountRef.current && p === 'auth' ? dataRef.current?.settings.startupPage ?? 'home' : p)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // A new student picks a class first.
  useEffect(() => {
    if (data && !data.profile.classId && page !== 'class' && page !== 'landing') setPage('class')
  }, [data, page])

  /* ---------- Account ---------- */

  const loadTimers = useRef<number[]>([])
  useEffect(() => () => loadTimers.current.forEach(clearTimeout), [])

  const showLoading = useCallback(() => {
    loadTimers.current.forEach(clearTimeout)
    setLoading('on')
    loadTimers.current = [
      window.setTimeout(() => setLoading('leaving'), LOADING_MS),
      window.setTimeout(() => setLoading(null), LOADING_MS + 420),
    ]
  }, [])

  const enter = async (url: string, body: unknown) => {
    const res = await api<{ user: Account; workspace: UserData }>('POST', url, body)
    if (!res.data) return res.error
    const { user, workspace } = res.data
    const progress = newest(user, workspace)
    showLoading()
    setSessionExpired(false)
    setAccountState(user)
    setData(progress)
    accountRef.current = user
    dataRef.current = progress
    saved.current = db.stamp(workspace)
    setApiAccount(user.id)
    saveNow()
    const wanted = bootstrap.returnUrl ? pageFromPathname(bootstrap.returnUrl.split('?')[0]) : null
    setPage(progress.profile.classId ? wanted ?? progress.settings.startupPage : 'class')
    return null
  }

  const leave = (next: Page = 'landing') => {
    window.clearTimeout(saveTimer.current)
    selectSemester(null)
    setGuestLanguage(language)
    setAccountState(null)
    setData(null)
    setSessionExpired(false)
    setPage(next)
  }

  const value = useMemo<Ctx>(
    () => ({
      account,
      setAccount: setAccountState,
      data: view,
      allData: data,
      archive,
      selectSemester,
      page,
      initialSettingsTab: bootstrap.initialTab,
      go: (p) => {
        setPage(p)
        if (p !== 'journey') window.scrollTo({ top: 0 })
      },
      update,
      saveNow,
      setFriends: (circle) => {
        if (!dataRef.current) return
        const ids = (students: FriendCircle['friends']) => students.map((s) => s.id)
        dataRef.current = {
          ...dataRef.current,
          friends: ids(circle.friends),
          incoming: ids(circle.incoming),
          outgoing: ids(circle.outgoing),
        }
        setData(dataRef.current)
      },
      signUp: (username, email, password) =>
        enter('/api/auth/register', { username: username.trim().replace(/^@/, ''), email: email.trim(), password }),
      signIn: (identifier, password) => enter('/api/auth/login', { email: identifier.trim(), password }),
      signOut: async () => {
        await saveNow()
        const res = await api('POST', '/api/auth/logout')
        if (res.ok || res.status === 401) leave()
        else toast(res.error)
      },
      leave: () => {
        if (account) db.removeFromDevice(account.id)
        leave()
      },
      language,
      setGuestLanguage,
      toast,
      toastMsg,
      loading,
      sessionExpired,
      reauthenticate: () => {
        sessionStorage.setItem('gradey:authMode', 'signin')
        leave('auth')
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account, data, view, archive, page, update, language, toastMsg, loading, sessionExpired],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
