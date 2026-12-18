import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as db from './db'
import { setConfirmPrompts, setDateFormat } from './game'
import type { Account, Activity, Page, UserData } from './types'

export type Mutator = (d: UserData) => void

interface Ctx {
  account: Account | null
  data: UserData | null
  page: Page
  go: (p: Page) => void
  update: (fn: Mutator) => void
  refresh: () => void
  signUp: (username: string, email: string, password: string) => Promise<string | null>
  signIn: (identifier: string, password: string) => Promise<string | null>
  signOut: () => void
  toast: (msg: string) => void
  toastMsg: { id: number; msg: string } | null
  /** Loading screen phase: shown on app start and after signing in / up. */
  loading: 'on' | 'leaving' | null
}

export const LOADING_MS = 1700

const AppContext = createContext<Ctx | null>(null)

export function useApp() {
  const c = useContext(AppContext)
  if (!c) throw new Error('useApp outside provider')
  return c
}

/** Signed-in variant: pages behind auth can rely on account + data. */
export function useUser() {
  const c = useApp()
  return c as Ctx & { account: Account; data: UserData }
}

/* Mutation helpers used inside update(). */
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

const PUBLIC: Page[] = ['landing', 'auth']
const pageFromHash = (): Page | null => {
  const h = location.hash.replace('#/', '') as Page
  return h || null
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [accountId, setAccountId] = useState<string | null>(() => db.getSession())
  const [data, setData] = useState<UserData | null>(() => (accountId ? db.loadData(accountId) : null))
  const [account, setAccount] = useState<Account | null>(() => (accountId ? db.getAccount(accountId) : null))
  const [page, setPage] = useState<Page>(() => {
    const h = pageFromHash()
    if (!accountId || !db.getAccount(accountId)) return h === 'auth' ? 'auth' : 'landing'
    return h && !PUBLIC.includes(h) ? h : (db.loadData(accountId)?.settings.startupPage ?? 'home')
  })
  const [toastMsg, setToast] = useState<{ id: number; msg: string } | null>(null)
  const [loading, setLoading] = useState<'on' | 'leaving' | null>('on')
  const loadTimers = useRef<number[]>([])
  const showLoading = useCallback(() => {
    loadTimers.current.forEach(clearTimeout)
    setLoading('on')
    loadTimers.current = [window.setTimeout(() => setLoading('leaving'), LOADING_MS), window.setTimeout(() => setLoading(null), LOADING_MS + 500)]
  }, [])
  useEffect(() => {
    showLoading()
    return () => loadTimers.current.forEach(clearTimeout)
  }, [showLoading])
  const dataRef = useRef(data)
  dataRef.current = data
  setDateFormat(data?.settings.dateFormat ?? 'mdy-short')
  setConfirmPrompts(data?.settings.confirmPrompts ?? true)

  useEffect(() => {
    if (location.hash !== `#/${page}`) history.replaceState(null, '', `#/${page}`)
  }, [page])

  // Guard: stale session, or a new user who hasn't chosen a class yet.
  useEffect(() => {
    if (accountId && !account) {
      db.setSession(null)
      setAccountId(null)
      setPage('landing')
    }
    if (account && data && !data.profile.classId && page !== 'class') setPage('class')
  }, [accountId, account, data, page])

  const refresh = useCallback(() => {
    if (!accountId) return
    setData(db.loadData(accountId))
    setAccount(db.getAccount(accountId))
  }, [accountId])

  // Other tabs (another signed-in user) may send friend requests.
  useEffect(() => {
    const on = (e: StorageEvent) => e.key?.startsWith('gradey:') && refresh()
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [refresh])

  // Deadline / streak / quest day keys follow the time zone chosen in Settings.
  const savedTimeZone = data?.settings.timeZone
  useEffect(() => {
    if (savedTimeZone) db.setUserTimeZone(savedTimeZone)
  }, [savedTimeZone])

  const update = useCallback(
    (fn: Mutator) => {
      if (!accountId || !dataRef.current) return
      const next = structuredClone(dataRef.current)
      fn(next)
      next.lastActive = new Date().toISOString()
      if (!db.saveData(accountId, next)) setToast({ id: Date.now(), msg: 'Storage is full — try removing large study files.' })
      dataRef.current = next
      setData(next)
    },
    [accountId],
  )

  const begin = (acc: Account) => {
    showLoading()
    db.setSession(acc.id)
    setAccountId(acc.id)
    setAccount(acc)
    const d = db.loadData(acc.id)
    setData(d)
    setPage(d?.profile.classId ? d.settings.startupPage : 'class')
  }

  const value = useMemo<Ctx>(
    () => ({
      account,
      data,
      page,
      go: (p) => {
        setPage(p)
        if (p !== 'journey') window.scrollTo({ top: 0 })
        refresh()
      },
      update,
      refresh,
      signUp: async (u, e, p) => {
        const r = await db.createAccount(u, e, p)
        if (typeof r === 'string') return r
        begin(r)
        return null
      },
      signIn: async (i, p) => {
        const r = await db.verifyLogin(i, p)
        if (typeof r === 'string') return r
        begin(r)
        return null
      },
      signOut: () => {
        db.setSession(null)
        setAccountId(null)
        setAccount(null)
        setData(null)
        setPage('landing')
      },
      toast: (msg) => setToast({ id: Date.now(), msg }),
      toastMsg,
      loading,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account, data, page, update, refresh, toastMsg, loading],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
