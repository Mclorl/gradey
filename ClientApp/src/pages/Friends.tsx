import { useCallback, useEffect, useState } from 'react'
import { AvatarBubble } from '../components/Character'
import { Card, PageWrap } from '../components/ui'
import { mergeSort } from '../lib/algorithms'
import { api } from '../lib/api'
import { log, useUser } from '../lib/AppContext'
import { timeAgo } from '../lib/dates'
import { className } from '../lib/game'
import { tr, trn, type Text } from '../lib/i18n'
import type { FriendCircle, StudentCard } from '../lib/types'

const NOBODY: FriendCircle = { friends: [], incoming: [], outgoing: [] }
const SEARCH_AFTER_MS = 250

type Sort = 'streak' | 'level' | 'name'
const SORTS: Record<Sort, { label: Text; compare: (a: StudentCard, b: StudentCard) => number }> = {
  streak: { label: 'Streak', compare: (a, b) => b.streak - a.streak },
  level: { label: 'Level', compare: (a, b) => b.exp - a.exp },
  name: { label: 'Name', compare: (a, b) => a.displayName.localeCompare(b.displayName) },
}

const SCOPES = { friends: 'Friends', everyone: 'Everyone' } as const

function StreakTag({ days }: { days: number }) {
  return (
    <span className="badge rounded-pill streak-badge">
      <img alt="" width={10} height={12} src="/assets/ca2fc5547b041b46.svg" />
      {trn(days, '{n}-Day', '{n}-Day')}
    </span>
  )
}

function presence(lastActiveAt: string) {
  if (Date.now() - Date.parse(lastActiveAt) < 5 * 60_000) return { text: tr('Online'), color: '#286947', dot: '#286947' }
  return { text: tr('Offline · {when}', { when: timeAgo(lastActiveAt) }), color: '#7a6d5d', dot: '#a89d8e' }
}

function Identity({ s }: { s: StudentCard }) {
  return (
    <div className="d-flex flex-grow-1 align-items-center gap-2 overflow-hidden">
      <AvatarBubble avatar={s.avatar} size={34} />
      <div className="overflow-hidden">
        <p className="fw-semibold lh-sm text-truncate">{s.displayName}</p>
        <p className="small text-truncate text-body-tertiary">
          @{s.username} · Lv {s.level} {className(s.classId)}
        </p>
      </div>
    </div>
  )
}

const MEDALS = ['/assets/8d32544f4fff6207.svg', '/assets/973c38ba66c205d3.svg', '/assets/090230f74ee6972f.svg']
const chipBtn = 'btn btn-sm rounded-pill flex-shrink-0'

export default function Friends() {
  const { account, update, toast, saveNow, setFriends } = useUser()
  const [circle, setCircle] = useState(NOBODY)
  const [board, setBoard] = useState<StudentCard[]>([])
  const [scope, setScope] = useState<keyof typeof SCOPES>('friends')
  const [q, setQ] = useState('')
  const [results, setResults] = useState<StudentCard[]>([])
  const [msg, setMsg] = useState('')
  const [unfriend, setUnfriend] = useState(false)
  const [sort, setSort] = useState<Sort>('streak')
  const [allPending, setAllPending] = useState(false)

  const load = useCallback(async () => {
    await saveNow() // so the ranking counts EXP earned a moment ago
    const [people, ranking] = await Promise.all([
      api<FriendCircle>('GET', '/api/friends'),
      api<StudentCard[]>('GET', `/api/friends/leaderboard?everyone=${scope === 'everyone'}`),
    ])
    if (people.data) {
      setCircle(people.data)
      setFriends(people.data)
    }
    if (ranking.data) setBoard(ranking.data)
    const failed = people.error || ranking.error
    if (failed) toast(failed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope])

  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [load])

  const query = q.trim().replace(/^@/, '')
  useEffect(() => {
    if (!query) return setResults([])
    let current = true
    const t = setTimeout(async () => {
      const res = await api<StudentCard[]>('GET', `/api/friends/search?q=${encodeURIComponent(query)}`)
      if (current) setResults(res.data ?? [])
    }, SEARCH_AFTER_MS)
    return () => {
      current = false
      clearTimeout(t)
    }
  }, [query])

  const { incoming: pending, outgoing: sent } = circle
  const friends = mergeSort(circle.friends, SORTS[sort].compare)
  const has = (list: StudentCard[], s: StudentCard) => list.some((x) => x.id === s.id)

  const accept = async (s: StudentCard) => {
    const res = await api('PUT', `/api/friends/${s.id}`)
    if (!res.ok) toast(res.error)
    else {
      update((d) => log(d, tr('Became friends with @{username}', { username: s.username }), 'social'))
      setMsg(tr('You and @{username} are now friends', { username: s.username }))
    }
    await load()
  }

  const remove = async (s: StudentCard, done: string) => {
    const res = await api('DELETE', `/api/friends/${s.id}`)
    toast(res.ok ? done : res.error)
    await load()
  }

  const send = async (target?: StudentCard) => {
    if (!query) return setMsg(tr('Type a username to search'))
    const s = target ?? results.find((r) => r.username.toLowerCase() === query.toLowerCase()) ?? (results.length === 1 ? results[0] : undefined)
    if (!s) return setMsg(tr('No registered user matches “{query}”', { query }))
    if (has(circle.friends, s)) return setMsg(tr('@{username} is already your friend', { username: s.username }))
    if (has(sent, s)) return setMsg(tr('Request to @{username} is already pending', { username: s.username }))
    setQ('')
    if (has(pending, s)) return accept(s)

    const res = await api('POST', `/api/friends/${s.id}`)
    setMsg(res.ok ? tr('Friend request sent to @{username}', { username: s.username }) : res.error)
    await load()
  }

  const invite = async () => {
    const text = tr('Join me on Gradey! Sign up at {link} and add @{username}', { link: location.origin, username: account.username })
    try {
      await navigator.clipboard.writeText(text)
      toast(tr('Invite link copied to clipboard'))
    } catch {
      toast(text)
    }
  }

  return (
    <PageWrap>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div>
          <h1>{tr('Friends & Leaderboard')}</h1>
          <p className="mt-1 text-body-secondary">
            {tr('Build your study circle, compare weekly EXP, and keep each other’s streaks alive.')}
          </p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="badge badge-lg rounded-pill text-bg-dark d-inline-flex align-items-center gap-2">
            <img alt="" width={16} height={16} src="/assets/d7f157baa7c15c79.svg" />
            {trn(friends.length, 'Study Circle: {n} Friend', 'Study Circle: {n} Friends')}
          </span>
          <button type="button" onClick={invite} className="btn btn-outline-dark rounded-pill">
            {tr('Invite friends')}
          </button>
        </div>
      </div>

      {/* 2-Column Content (Figma #491:224) */}
      <div className="row g-4">
        {/* Left: Friend Lists */}
        <div className="col-lg-6">
          <Card className="h-100" bodyClassName="vstack gap-3">
            <div>
              <h2>{tr('Friend lists')}</h2>
              <p className="small text-body-tertiary">{tr('Search classmates by username and send friend requests')}</p>
            </div>

            {/* Search bar */}
            <div className="position-relative">
              <div className="input-group">
                <span className="input-group-text">
                  <img alt="" width={16} height={16} src="/assets/bd8785a2ad7b755d.svg" />
                </span>
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value)
                    setMsg('')
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder={tr('Search by username or display name')}
                  aria-label={tr('Search by username or display name')}
                  className="form-control"
                />
                <button type="button" aria-label={tr('Send friend request')} onClick={() => send()} className="btn btn-dark fs-5 lh-1">
                  +
                </button>
              </div>

              {query && results.length > 0 && (
                <div className="dropdown-menu show w-100 anim-card-pop" data-bs-popper="static">
                  {results.map((s) => {
                    const isFriend = has(circle.friends, s)
                    const isSent = has(sent, s)
                    const label: Text = isFriend ? 'Friends' : isSent ? 'Requested' : has(pending, s) ? 'Accept' : 'Add'
                    return (
                      <div key={s.id} className="dropdown-item d-flex align-items-center justify-content-between gap-2">
                        <Identity s={s} />
                        <button type="button" disabled={isFriend || isSent} onClick={() => send(s)} className={`${chipBtn} btn-dark`}>
                          {tr(label)}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {msg && (
                <p role="status" className="mt-2 fw-medium text-primary-emphasis">
                  {msg}
                </p>
              )}
            </div>

            {/* Pending invites */}
            <div className="rounded-3 border bg-body-tertiary p-3">
              <div className="d-flex align-items-center justify-content-between">
                <h3 className="h5">{tr('Pending invites ({n})', { n: pending.length })}</h3>
                {pending.length > 2 && (
                  <button type="button" onClick={() => setAllPending((v) => !v)} className="btn btn-link btn-sm p-0">
                    {allPending ? tr('See less') : tr('See more')}
                  </button>
                )}
              </div>
              <div className="vstack gap-2 mt-2">
                {pending.length === 0 && sent.length === 0 && (
                  <p className="small text-body-tertiary">{tr('No pending invites. Search for classmates above.')}</p>
                )}
                {(allPending ? pending : pending.slice(0, 2)).map((s) => (
                  <div key={s.id} className="d-flex align-items-center justify-content-between gap-2">
                    <Identity s={s} />
                    <button type="button" onClick={() => accept(s)} className={`${chipBtn} btn-dark`}>
                      {tr('Accept')}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s, tr('Declined the request from @{username}', { username: s.username }))}
                      className={`${chipBtn} btn-light`}
                    >
                      {tr('Decline')}
                    </button>
                  </div>
                ))}
                {sent.map((s) => (
                  <div key={s.id} className="d-flex align-items-center justify-content-between gap-2">
                    <Identity s={s} />
                    <span className="small text-nowrap text-body-secondary">{tr('Request sent')}</span>
                    <button
                      type="button"
                      onClick={() => remove(s, tr('Took back the request to @{username}', { username: s.username }))}
                      className={`${chipBtn} btn-light`}
                    >
                      {tr('Cancel')}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* My Friends */}
            <div className="flex-grow-1 rounded-3 border bg-body-tertiary p-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h3 className="h5">{tr('My Friends ({n})', { n: friends.length })}</h3>
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={unfriend}
                    onClick={() => setUnfriend((u) => !u)}
                    className={`${chipBtn} ${unfriend ? 'btn-dark' : 'btn-light'}`}
                  >
                    {unfriend ? tr('Done') : tr('Manage')}
                  </button>
                  <label className="d-flex align-items-center gap-2 small text-body-secondary">
                    {tr('Sort:')}
                    <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="form-select form-select-sm w-auto">
                      {(Object.keys(SORTS) as Sort[]).map((k) => (
                        <option key={k} value={k}>
                          {tr(SORTS[k].label)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="friend-list gradey-scroll vstack gap-3 mt-3 overflow-auto">
                {friends.length === 0 && (
                  <p className="text-body-tertiary">{tr('No friends yet — send a request to build your study circle.')}</p>
                )}
                {friends.map((s) => {
                  const status = presence(s.lastActiveAt)
                  return (
                    <div key={s.id} className="d-flex align-items-center gap-2 gap-sm-3">
                      <Identity s={s} />
                      <span className="d-none d-sm-block">
                        <StreakTag days={s.streak} />
                      </span>
                      {unfriend ? (
                        <button
                          type="button"
                          onClick={() => remove(s, tr('Removed @{username}', { username: s.username }))}
                          className={`${chipBtn} btn-outline-danger`}
                        >
                          {tr('Remove')}
                        </button>
                      ) : (
                        <span className="d-flex align-items-center gap-1 small fw-medium text-nowrap" style={{ color: status.color }}>
                          <span className="status-dot" style={{ background: status.dot }} />
                          {status.text}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Multiplayer Leaderboard */}
        <div className="col-lg-6">
          <Card className="h-100" bodyClassName="vstack gap-3">
            <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
              <div>
                <h2>{tr('Multiplayer Leaderboard')}</h2>
                <p className="small text-body-tertiary">{tr('Weekly XP ranking with active streaks')}</p>
              </div>
              <div className="nav nav-pills rounded-pill border bg-body-tertiary p-1">
                {(Object.keys(SCOPES) as (keyof typeof SCOPES)[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setScope(s)}
                    className={`nav-link rounded-pill py-1 small ${scope === s ? 'active' : ''}`}
                  >
                    {tr(SCOPES[s])}
                  </button>
                ))}
              </div>
            </div>

            <div className="ranking gradey-scroll table-responsive rounded-3 border bg-body-tertiary">
              <table className="table align-middle">
                <thead>
                  <tr className="eyebrow">
                    <th scope="col">{tr('Rank')}</th>
                    <th scope="col">{tr('Student')}</th>
                    <th scope="col" className="d-none d-sm-table-cell text-center">
                      {tr('Streak')}
                    </th>
                    <th scope="col" className="text-end">
                      {tr('Weekly XP')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((s, i) => (
                    <tr key={s.id} className={s.id === account.id ? 'table-active' : ''}>
                      <td className="text-center">
                        {i < 3 ? (
                          <img alt={tr('Rank {n}', { n: i + 1 })} width={32} height={32} src={MEDALS[i]} />
                        ) : (
                          <span className="fw-bold">{i + 1}</span>
                        )}
                      </td>
                      <td>
                        <Identity s={s} />
                      </td>
                      <td className="d-none d-sm-table-cell text-center">
                        <StreakTag days={s.streak} />
                      </td>
                      <td className="text-end fw-bold text-nowrap">{s.weeklyExp.toLocaleString()} XP</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </PageWrap>
  )
}
