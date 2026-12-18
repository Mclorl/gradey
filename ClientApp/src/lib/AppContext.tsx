import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as db from './db'
import { overallAverage, setConfirmPrompts, setDateFormat, stats } from './game'
import { normalizeInitialPage, PAGE_PATHS, pageFromPathname } from './routes'
import { editSemester, findSemester, viewSemester } from './semesters'
import type { Account, Activity, MvcBootstrap, Page, Semester, UserData } from './types'

export type Mutator = (d: UserData) => void

interface Ctx {
  account: Account | null
  /** The selected semester's data: its subjects, journeys and tasks. */
  data: UserData | null
  /** Data across every semester, for totals such as achievements. */
  allData: UserData | null
  /** The archived semester being viewed, or null for the current one. */
  archive: Semester | null
  selectSemester: (id: string | null) => void
  page: Page
  dbConnected: boolean
  initialSettingsTab?: string
  go: (p: Page) => void
  /** Changes the selected semester's data, or another semester's when given (null is the current one). */
  update: (fn: Mutator, semester?: string | null) => void
  refresh: () => void
  signUp: (username: string, email: string, password: string) => Promise<string | null>
  signIn: (identifier: string, password: string) => Promise<string | null>
  signOut: () => void
  toast: (msg: string) => void
  toastMsg: { id: number; msg: string } | null
  loading: 'on' | 'leaving' | null
  /** True when the server login has expired and recent changes exist only on this device. */
  sessionExpired: boolean
  /** Drop the dead session (keeping local data) and open the sign-in page. */
  reauthenticate: () => void
}

export const LOADING_MS = 1200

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
  const k = db.today()
  d.heatmap[k] = (d.heatmap[k] ?? 0) + 1
}

export function grantExp(d: UserData, amount: number, reason: string) {
  d.exp += amount
  d.expLog.push({ date: new Date().toISOString(), amount, reason })
  d.expLog = d.expLog.slice(-300)
}

const SEMESTER_KEY = 'gradey:semester'

const PUBLIC: Page[] = ['landing', 'auth']

function parseServerState(raw?: string | null, fallbackName = ''): UserData | null {
  if (!raw || raw === '{}') return null
  try {
    const parsed = JSON.parse(raw) as db.SavedData
    if (!parsed || typeof parsed !== 'object' || Object.keys(parsed).length === 0) return null
    return db.hydrateData(parsed, fallbackName)
  } catch {
    return null
  }
}

/** `lastActive` stored inside a server state blob (0 if absent), read from the raw JSON. */
function stateStamp(raw?: string | null): number {
  if (!raw) return 0
  try {
    return db.stampOf((JSON.parse(raw) as { lastActive?: string } | null)?.lastActive)
  } catch {
    return 0
  }
}

export function AppProvider({ children, bootstrap }: { children: ReactNode; bootstrap: MvcBootstrap }) {
  // Hydrate initial account from ASP.NET Core server session if present, else browser session
  const [accountId, setAccountId] = useState<string | null>(() => {
    if (bootstrap.authUser?.id) {
      const srv = bootstrap.authUser
      const acc: Account = {
        id: srv.id,
        username: srv.username,
        email: srv.email,
        passwordHash: '',
        createdAt: srv.createdAt ?? new Date().toISOString(),
        serverSynced: true,
      }
      db.upsertLocalAccount(acc)
      db.setSession(acc.id)
      const serverData = parseServerState(bootstrap.stateJson, srv.nickname || srv.username)
      if (serverData) {
        const localData = db.loadData(acc.id)
        if (localData && db.localStamp(acc.id) > stateStamp(bootstrap.stateJson)) {
          // This device has newer work than the server (an earlier save never arrived).
          // Keep it and let the mount effect below upload it.
          db.markPending(acc.id, localData.lastActive)
        } else {
          db.saveData(acc.id, serverData)
          db.clearPending(acc.id)
        }
      } else if (!db.loadData(acc.id)) {
        const fresh = db.freshData(srv.nickname || srv.username)
        if (srv.classSlug) fresh.profile.classId = srv.classSlug as UserData['profile']['classId']
        if (srv.xp) fresh.exp = srv.xp
        db.saveData(acc.id, fresh)
      }
      return acc.id
    }
    return db.getSession()
  })

  const [data, setData] = useState<UserData | null>(() => (accountId ? db.loadData(accountId) : null))
  const [account, setAccount] = useState<Account | null>(() => (accountId ? db.getAccount(accountId) : null))

  const [page, setPage] = useState<Page>(() => {
    const fromServer = normalizeInitialPage(bootstrap.initialPage)
    const fromUrl = pageFromPathname(window.location.pathname)
    const requested = fromServer ?? fromUrl

    if (bootstrap.authMode) {
      sessionStorage.setItem('gradey:authMode', bootstrap.authMode)
    }

    if (!accountId || !db.getAccount(accountId)) {
      return requested === 'auth' ? 'auth' : 'landing'
    }

    if (requested && !PUBLIC.includes(requested)) return requested
    if (requested === 'landing') return 'landing'
    return db.loadData(accountId)?.settings.startupPage ?? 'home'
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
  const loadTimers = useRef<number[]>([])
  const syncTimer = useRef<number | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data
  const accountRef = useRef(account)
  accountRef.current = account

  setDateFormat(data?.settings.dateFormat ?? 'mdy-short')
  setConfirmPrompts(data?.settings.confirmPrompts ?? true)

  const showLoading = useCallback(() => {
    loadTimers.current.forEach(clearTimeout)
    setLoading('on')
    loadTimers.current = [
      window.setTimeout(() => setLoading('leaving'), LOADING_MS),
      window.setTimeout(() => setLoading(null), LOADING_MS + 420),
    ]
  }, [])

  useEffect(
    () => () => {
      loadTimers.current.forEach(clearTimeout)
      if (syncTimer.current) window.clearTimeout(syncTimer.current)
    },
    [],
  )

  // Keep real ASP.NET Core MVC paths synchronized in browser URL bar
  useEffect(() => {
    const targetPath = PAGE_PATHS[page]
    if (!targetPath) return
    const current = window.location.pathname.replace(/\/+$/, '') || '/'
    if (page === 'auth' && (current.toLowerCase() === '/auth/login' || current.toLowerCase() === '/auth/register')) {
      return
    }
    if (current.toLowerCase() !== targetPath.toLowerCase()) {
      window.history.pushState({ page }, '', targetPath)
    }
  }, [page])

  useEffect(() => {
    const onPop = () => {
      const p = pageFromPathname(window.location.pathname)
      if (!p) return
      if (accountRef.current && p === 'auth') {
        setPage(dataRef.current?.settings.startupPage ?? 'home')
      } else {
        setPage(p)
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Guard: stale session or new user who hasn't selected a class
  useEffect(() => {
    if (accountId && !account) {
      db.setSession(null)
      setAccountId(null)
      setPage('landing')
    }
    if (account && data && !data.profile.classId && page !== 'class' && page !== 'landing') {
      setPage('class')
    }
  }, [accountId, account, data, page])

  const refresh = useCallback(() => {
    if (!accountId) return
    setData(db.loadData(accountId))
    setAccount(db.getAccount(accountId))
  }, [accountId])

  useEffect(() => {
    const on = (e: StorageEvent) => e.key?.startsWith('gradey:') && refresh()
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [refresh])

  const syncToBackend = useCallback((acc: Account | null, next: UserData) => {
    if (!acc?.serverSynced) return
    if (syncTimer.current) window.clearTimeout(syncTimer.current)
    const stamp = next.lastActive
    syncTimer.current = window.setTimeout(async () => {
      const s = stats(next.exp)
      const avg = overallAverage(next.subjects)
      try {
        const res = await fetch('/api/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: acc.username,
            displayName: next.profile.displayName,
            classSlug: next.profile.classId,
            xp: next.exp,
            level: s.level,
            overallGrade: avg != null ? Number(avg.toFixed(2)) : 0,
            stateJson: JSON.stringify(next),
          }),
        })
        const json = await res.json().catch(() => null)
        if (res.status === 401 || json?.sessionExpired) {
          // Login expired: the work is only on this device. Keep it marked as unsynced and tell the user.
          setSessionExpired(true)
          return
        }
        if (res.ok && json?.persisted === true) {
          db.clearPending(acc.id, stamp)
          setSessionExpired(false)
        }
        // Anything else (database down, etc.): leave it marked as unsynced; the next save or reconnect retries.
      } catch {
        /* offline: stays marked as unsynced and is retried later */
      }
    }, 450)
  }, [])

  // Upload anything that was saved here but never reached the server (on load, and when back online).
  useEffect(() => {
    const flush = () => {
      const acc = accountRef.current
      const d = dataRef.current
      if (acc?.serverSynced && d && db.getPending(acc.id)) syncToBackend(acc, d)
    }
    flush()
    window.addEventListener('online', flush)
    return () => window.removeEventListener('online', flush)
  }, [syncToBackend])

  const update = useCallback(
    (fn: Mutator, semester: string | null = semesterId) => {
      if (!accountId || !dataRef.current) return
      const next = editSemester(structuredClone(dataRef.current), semester, fn)
      next.lastActive = new Date().toISOString()
      if (!db.saveData(accountId, next)) {
        setToast({ id: Date.now(), msg: 'Browser storage is full — try removing large study files.' })
      }
      dataRef.current = next
      setData(next)
      if (accountRef.current?.serverSynced) db.markPending(accountId, next.lastActive)
      syncToBackend(accountRef.current, next)
    },
    [accountId, semesterId, syncToBackend],
  )

  const begin = (acc: Account, initialData?: UserData | null, pushLocal = false) => {
    showLoading()
    setSessionExpired(false)
    db.upsertLocalAccount(acc)
    db.setSession(acc.id)
    setAccountId(acc.id)
    setAccount(acc)
    const d = initialData ?? db.loadData(acc.id) ?? db.freshData(acc.username)
    db.saveData(acc.id, d)
    setData(d)
    dataRef.current = d
    accountRef.current = acc
    if (pushLocal) {
      // Local copy is newer than the server's: upload it so the old server copy can't come back.
      db.markPending(acc.id, d.lastActive)
      syncToBackend(acc, d)
    }
    setPage(d.profile.classId ? d.settings.startupPage : 'class')
  }

  const value = useMemo<Ctx>(
    () => ({
      account,
      data: view,
      allData: data,
      archive,
      selectSemester,
      page,
      dbConnected: !!bootstrap.dbConnected,
      initialSettingsTab: bootstrap.initialTab,
      go: (p) => {
        setPage(p)
        if (p !== 'journey') window.scrollTo({ top: 0 })
        refresh()
      },
      update,
      refresh,
      signUp: async (u, e, p) => {
        const cleanU = u.trim().replace(/^@/, '')
        const cleanE = e.trim().toLowerCase()
        if (!/^[a-zA-Z0-9_.]{3,20}$/.test(cleanU)) return 'Username must be 3–20 letters, numbers, dots or underscores.'
        if (!/^\S+@\S+\.\S+$/.test(cleanE)) return 'Enter a valid email address.'
        if (p.length < 6) return 'Password must be at least 6 characters.'

        try {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: cleanU, email: cleanE, password: p }),
          })
          const json = await res.json().catch(() => null)
          if (res.ok && json?.success && json.user) {
            const acc: Account = {
              id: String(json.user.id),
              username: json.user.username || cleanU,
              email: json.user.email || cleanE,
              passwordHash: '',
              createdAt: json.user.createdAt || new Date().toISOString(),
              serverSynced: true,
            }
            begin(acc, db.freshData(acc.username))
            return null
          }
          if (res.status !== 503 && json?.message) {
            return String(json.message)
          }
        } catch {
          /* fall through to local account store */
        }

        const local = await db.createAccount(cleanU, cleanE, p)
        if (typeof local === 'string') return local
        begin(local)
        return null
      },
      signIn: async (identifier, p) => {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: identifier.trim(), password: p }),
          })
          const json = await res.json().catch(() => null)
          if (res.status === 429) {
            // Locked out by the server: show its message and do NOT fall back to local accounts.
            return String(json?.message ?? 'Too many failed attempts. Please try again later.')
          }
          if (res.ok && json?.success && json.user) {
            const acc: Account = {
              id: String(json.user.id),
              username: json.user.username,
              email: json.user.email,
              passwordHash: '',
              createdAt: json.user.createdAt || new Date().toISOString(),
              serverSynced: true,
            }
            const parsed = parseServerState(json.stateJson, json.user.nickname || acc.username)
            // Work saved on this device while the login had expired is newer than the server copy.
            const localIsNewer = !!parsed && !!db.loadData(acc.id) && db.localStamp(acc.id) > stateStamp(json.stateJson)
            if (parsed && !localIsNewer) {
              db.clearPending(acc.id)
              begin(acc, parsed)
            } else {
              const existing = db.loadData(acc.id) ?? db.freshData(json.user.nickname || acc.username)
              if (json.user.classSlug && !existing.profile.classId) {
                existing.profile.classId = json.user.classSlug
              }
              begin(acc, existing, localIsNewer || !!db.getPending(acc.id))
            }
            return null
          }
          if (res.status !== 503 && json?.message) {
            // Also check local browser accounts if user previously created one offline
            const localTry = await db.verifyLogin(identifier, p)
            if (typeof localTry !== 'string') {
              begin(localTry)
              return null
            }
            return String(json.message)
          }
        } catch {
          /* fall through to local account store */
        }

        const local = await db.verifyLogin(identifier, p)
        if (typeof local === 'string') return local
        begin(local)
        return null
      },
      signOut: () => {
        selectSemester(null)
        if (syncTimer.current) {
          window.clearTimeout(syncTimer.current)
          syncTimer.current = null
        }
        fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined)
        db.setSession(null)
        setAccountId(null)
        setAccount(null)
        setData(null)
        setPage('landing')
      },
      toast: (msg) => setToast({ id: Date.now(), msg }),
      toastMsg,
      loading,
      sessionExpired,
      reauthenticate: () => {
        // The server login is dead. Drop the session but KEEP this device's data: it holds the unsynced work
        // and is merged back in when the user signs in again.
        if (syncTimer.current) {
          window.clearTimeout(syncTimer.current)
          syncTimer.current = null
        }
        db.setSession(null)
        setAccountId(null)
        setAccount(null)
        setData(null)
        setSessionExpired(false)
        sessionStorage.setItem('gradey:authMode', 'signin')
        setPage('auth')
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account, data, view, archive, page, update, refresh, toastMsg, loading, sessionExpired],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
