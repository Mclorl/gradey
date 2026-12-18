import { useMemo, useState } from 'react'
import { AvatarBubble } from '../components/Character'
import { Card, PageWrap } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { listAccounts, loadData, patchOther } from '../lib/db'
import { className, stats, streak, weeklyExp } from '../lib/game'
import type { UserData } from '../lib/types'

interface Person {
  id: string
  username: string
  name: string
  data: UserData
  level: number
  streak: number
  weekly: number
}

function people(meId: string, me: UserData): Person[] {
  return listAccounts().flatMap((a) => {
    const d = a.id === meId ? me : loadData(a.id)
    if (!d) return []
    return [
      {
        id: a.id,
        username: a.username,
        name: d.profile.displayName || a.username,
        data: d,
        level: stats(d.exp).level,
        streak: streak(d.heatmap),
        weekly: weeklyExp(d),
      },
    ]
  })
}

function StreakTag({ days }: { days: number }) {
  return (
    <span className="badge rounded-pill streak-badge">
      <img alt="" width={10} height={12} src="/assets/ca2fc5547b041b46.svg" />
      {days}-Day
    </span>
  )
}

function presence(d: UserData) {
  const mins = (Date.now() - new Date(d.lastActive).getTime()) / 60000
  if (mins < 5) return { text: 'Online', color: '#286947', dot: '#286947' }
  const ago = mins < 60 ? `${Math.round(mins)}m ago` : mins < 1440 ? `${Math.round(mins / 60)}h ago` : `${Math.round(mins / 1440)}d ago`
  return { text: `Offline · ${ago}`, color: '#7a6d5d', dot: '#a89d8e' }
}

function Identity({ p }: { p: Person }) {
  return (
    <div className="d-flex flex-grow-1 align-items-center gap-2 overflow-hidden">
      <AvatarBubble avatar={p.data.profile.avatar} size={34} />
      <div className="overflow-hidden">
        <p className="fw-semibold lh-sm text-truncate">{p.name}</p>
        <p className="small text-truncate text-body-tertiary">
          @{p.username} · Lv {p.level} {className(p.data.profile.classId)}
        </p>
      </div>
    </div>
  )
}

const MEDALS = ['/assets/8d32544f4fff6207.svg', '/assets/973c38ba66c205d3.svg', '/assets/090230f74ee6972f.svg']
const chipBtn = 'btn btn-sm rounded-pill flex-shrink-0'

export default function Friends() {
  const { data, account, update, toast, refresh } = useUser()
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [unfriend, setUnfriend] = useState(false)
  const [sort, setSort] = useState<'streak' | 'level' | 'name'>('streak')
  const [allPending, setAllPending] = useState(false)
  const [scope, setScope] = useState<'friends' | 'everyone'>('friends')

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const everyone = useMemo(() => people(account.id, data), [data, account.id])
  const byId = (id: string) => everyone.find((p) => p.id === id)
  const results = q.trim()
    ? everyone
        .filter(
          (p) =>
            p.id !== account.id &&
            (p.username.toLowerCase().includes(q.trim().replace(/^@/, '').toLowerCase()) ||
              p.name.toLowerCase().includes(q.trim().toLowerCase())),
        )
        .slice(0, 5)
    : []

  const friends = data.friends.map(byId).filter(Boolean) as Person[]
  friends.sort((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name) : sort === 'level' ? b.level - a.level || b.data.exp - a.data.exp : b.streak - a.streak,
  )
  const pending = data.incoming.map(byId).filter(Boolean) as Person[]
  const sent = data.outgoing.map(byId).filter(Boolean) as Person[]
  const board = (scope === 'friends' ? everyone.filter((p) => p.id === account.id || data.friends.includes(p.id)) : everyone).sort(
    (a, b) => b.weekly - a.weekly || b.data.exp - a.data.exp,
  )

  const accept = (p: Person) => {
    update((d) => {
      d.incoming = d.incoming.filter((x) => x !== p.id)
      d.outgoing = d.outgoing.filter((x) => x !== p.id)
      if (!d.friends.includes(p.id)) d.friends.push(p.id)
      log(d, `Became friends with @${p.username}`, 'social')
    })
    patchOther(p.id, (o) => {
      o.outgoing = o.outgoing.filter((x) => x !== account.id)
      o.incoming = o.incoming.filter((x) => x !== account.id)
      if (!o.friends.includes(account.id)) o.friends.push(account.id)
    })
  }

  const send = (target?: Person) => {
    const p =
      target ??
      results.find((r) => r.username.toLowerCase() === q.trim().replace(/^@/, '').toLowerCase()) ??
      (results.length === 1 ? results[0] : undefined)
    if (!p) return setMsg(q.trim() ? `No registered user matches “${q.trim()}”` : 'Type a username to search')
    if (data.friends.includes(p.id)) return setMsg(`@${p.username} is already your friend`)
    if (data.incoming.includes(p.id)) {
      accept(p)
      setQ('')
      return setMsg(`You and @${p.username} are now friends`)
    }
    if (data.outgoing.includes(p.id)) return setMsg(`Request to @${p.username} is already pending`)
    update((d) => void d.outgoing.push(p.id))
    patchOther(p.id, (o) => void (!o.incoming.includes(account.id) && o.incoming.push(account.id)))
    setQ('')
    setMsg(`Friend request sent to @${p.username}`)
  }

  return (
    <PageWrap>
      {/* Header */}
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div>
          <h1>Friends &amp; Leaderboard</h1>
          <p className="mt-1 text-body-secondary">
            Build your study circle, compare weekly EXP, and keep each other’s streaks alive.
          </p>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="badge badge-lg rounded-pill text-bg-dark d-inline-flex align-items-center gap-2">
            <img alt="" width={16} height={16} src="/assets/d7f157baa7c15c79.svg" />
            Study Circle: {friends.length} {friends.length === 1 ? 'Friend' : 'Friends'}
          </span>
          <button
            type="button"
            onClick={async () => {
              const text = `Join me on Gradey! Sign up at ${location.origin} and add @${account.username}`
              try {
                await navigator.clipboard.writeText(text)
                toast('Invite link copied to clipboard')
              } catch {
                toast(text)
              }
            }}
            className="btn btn-outline-dark rounded-pill"
          >
            Invite friends
          </button>
        </div>
      </div>

      {/* 2-Column Content (Figma #491:224) */}
      <div className="row g-4">
        {/* Left: Friend Lists */}
        <div className="col-lg-6">
          <Card className="h-100" bodyClassName="vstack gap-3">
            <div>
              <h2>Friend lists</h2>
              <p className="small text-body-tertiary">Search classmates by username and send friend requests</p>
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
                  placeholder="Search by username or display name"
                  aria-label="Search by username or display name"
                  className="form-control"
                />
                <button type="button" aria-label="Send friend request" onClick={() => send()} className="btn btn-dark fs-5 lh-1">
                  +
                </button>
              </div>

              {results.length > 0 && (
                <div className="dropdown-menu show w-100 anim-card-pop" data-bs-popper="static">
                  {results.map((p) => {
                    const rel = data.friends.includes(p.id)
                      ? 'Friends'
                      : data.outgoing.includes(p.id)
                        ? 'Requested'
                        : data.incoming.includes(p.id)
                          ? 'Accept'
                          : 'Add'
                    return (
                      <div key={p.id} className="dropdown-item d-flex align-items-center justify-content-between gap-2">
                        <Identity p={p} />
                        <button
                          type="button"
                          disabled={rel === 'Friends' || rel === 'Requested'}
                          onClick={() => send(p)}
                          className={`${chipBtn} btn-dark`}
                        >
                          {rel}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {msg && <p className="mt-2 fw-medium text-primary-emphasis">{msg}</p>}
            </div>

            {/* Pending invites */}
            <div className="rounded-3 border bg-body-tertiary p-3">
              <div className="d-flex align-items-center justify-content-between">
                <h3 className="h5">Pending invites ({pending.length})</h3>
                {pending.length > 2 && (
                  <button type="button" onClick={() => setAllPending((v) => !v)} className="btn btn-link btn-sm p-0">
                    {allPending ? 'See less' : 'See more'}
                  </button>
                )}
              </div>
              <div className="vstack gap-2 mt-2">
                {pending.length === 0 && sent.length === 0 && (
                  <p className="small text-body-tertiary">No pending invites. Search for classmates above.</p>
                )}
                {(allPending ? pending : pending.slice(0, 2)).map((p) => (
                  <div key={p.id} className="d-flex align-items-center justify-content-between gap-2">
                    <Identity p={p} />
                    <button type="button" onClick={() => accept(p)} className={`${chipBtn} btn-dark`}>
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        update((d) => void (d.incoming = d.incoming.filter((x) => x !== p.id)))
                        patchOther(p.id, (o) => void (o.outgoing = o.outgoing.filter((x) => x !== account.id)))
                      }}
                      className={`${chipBtn} btn-light`}
                    >
                      Decline
                    </button>
                  </div>
                ))}
                {sent.map((p) => (
                  <div key={p.id} className="d-flex align-items-center justify-content-between gap-2 opacity-75">
                    <Identity p={p} />
                    <span className="small text-nowrap text-body-secondary">Request sent</span>
                  </div>
                ))}
              </div>
            </div>

            {/* My Friends */}
            <div className="flex-grow-1 rounded-3 border bg-body-tertiary p-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h3 className="h5">My Friends ({friends.length})</h3>
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={unfriend}
                    onClick={() => setUnfriend((u) => !u)}
                    className={`${chipBtn} ${unfriend ? 'btn-dark' : 'btn-light'}`}
                  >
                    {unfriend ? 'Done' : 'Manage'}
                  </button>
                  <label className="d-flex align-items-center gap-2 small text-body-secondary">
                    Sort:
                    <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="form-select form-select-sm w-auto">
                      <option value="streak">Streak</option>
                      <option value="level">Level</option>
                      <option value="name">Name</option>
                    </select>
                  </label>
                </div>
              </div>

              <div className="friend-list gradey-scroll vstack gap-3 mt-3 overflow-auto">
                {friends.length === 0 && (
                  <p className="text-body-tertiary">No friends yet — send a request to build your study circle.</p>
                )}
                {friends.map((p) => {
                  const st = presence(p.data)
                  return (
                    <div key={p.id} className="d-flex align-items-center gap-2 gap-sm-3">
                      <Identity p={p} />
                      <span className="d-none d-sm-block">
                        <StreakTag days={p.streak} />
                      </span>
                      {unfriend ? (
                        <button
                          type="button"
                          onClick={() => {
                            update((d) => void (d.friends = d.friends.filter((x) => x !== p.id)))
                            patchOther(p.id, (o) => void (o.friends = o.friends.filter((x) => x !== account.id)))
                            toast(`Removed @${p.username}`)
                          }}
                          className={`${chipBtn} btn-outline-danger`}
                        >
                          Remove
                        </button>
                      ) : (
                        <span className="d-flex align-items-center gap-1 small fw-medium text-nowrap" style={{ color: st.color }}>
                          <span className="status-dot" style={{ background: st.dot }} />
                          {st.text}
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
                <h2>Multiplayer Leaderboard</h2>
                <p className="small text-body-tertiary">Weekly XP ranking with active streaks</p>
              </div>
              <div className="nav nav-pills rounded-pill border bg-body-tertiary p-1">
                {(['friends', 'everyone'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setScope(s)
                      refresh()
                    }}
                    className={`nav-link rounded-pill py-1 small text-capitalize ${scope === s ? 'active' : ''}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="ranking gradey-scroll table-responsive rounded-3 border bg-body-tertiary">
              <table className="table align-middle">
                <thead>
                  <tr className="eyebrow">
                    <th scope="col">Rank</th>
                    <th scope="col">Student</th>
                    <th scope="col" className="d-none d-sm-table-cell text-center">
                      Streak
                    </th>
                    <th scope="col" className="text-end">
                      Weekly XP
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {board.map((p, i) => (
                    <tr key={p.id} className={p.id === account.id ? 'table-active' : ''}>
                      <td className="text-center">
                        {i < 3 ? (
                          <img alt={`Rank ${i + 1}`} width={32} height={32} src={MEDALS[i]} />
                        ) : (
                          <span className="fw-bold">{i + 1}</span>
                        )}
                      </td>
                      <td>
                        <Identity p={p} />
                      </td>
                      <td className="d-none d-sm-table-cell text-center">
                        <StreakTag days={p.streak} />
                      </td>
                      <td className="text-end fw-bold text-nowrap">{p.weekly.toLocaleString()} XP</td>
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
