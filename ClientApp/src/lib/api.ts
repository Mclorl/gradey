import { tr, trn, trServer } from './i18n'

export interface Result<T> {
  ok: boolean
  /** HTTP status, or 0 when the server could not be reached. */
  status: number
  data: T | null
  /** What went wrong, in the student's language. */
  error: string
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

let csrfToken = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? ''
let accountId: string | null = null

/** The account this tab shows. Another tab can sign in as someone else, and the login cookie is shared. */
export const setApiAccount = (id: string | null) => (accountId = id)

function describe(status: number, json: { message?: string; attemptsRemaining?: number; retryAfterSeconds?: number } | null) {
  if (status === 0) return tr('Gradey can’t reach the server. Check your connection and try again.')
  if (json?.retryAfterSeconds) {
    return trn(Math.ceil(json.retryAfterSeconds / 60), 'Too many wrong passwords. Try again in {n} minute.', 'Too many wrong passwords. Try again in {n} minutes.')
  }
  const message = json?.message ? trServer(json.message) : tr('Something went wrong. Please try again.')
  const left = json?.attemptsRemaining
  return left != null && left <= 2
    ? `${message} ${trn(left, '{n} attempt left before a temporary lock.', '{n} attempts left before a temporary lock.')}`
    : message
}

/** Gets a token that fits the current login. False when this tab's student is no longer the one signed in. */
async function renewToken() {
  const res = await fetch('/api/auth/me')
  const json = (await res.json()) as { csrfToken: string; user: { id: string } | null }
  csrfToken = json.csrfToken
  return (json.user?.id ?? null) === accountId
}

export async function api<T = unknown>(method: Method, url: string, body?: unknown, retry = true): Promise<Result<T>> {
  let res: Response
  let json
  try {
    res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrfToken },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    json = await res.json().catch(() => null)
    // A refused token has no message. It happens when the login changed since this page was opened.
    if (res.status === 400 && !json && retry) {
      return (await renewToken()) ? api<T>(method, url, body, false) : { ok: false, status: 401, data: null, error: describe(401, null) }
    }
  } catch {
    return { ok: false, status: 0, data: null, error: describe(0, null) }
  }
  if (json?.csrfToken) csrfToken = json.csrfToken
  return { ok: res.ok, status: res.status, data: res.ok ? (json as T) : null, error: res.ok ? '' : describe(res.status, json) }
}
