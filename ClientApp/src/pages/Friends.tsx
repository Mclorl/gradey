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
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ff683a]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#d46910]">
      <img alt="" className="h-3 w-2.5" src="/assets/ca2fc5547b041b46.svg" />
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
    <div className="flex min-w-0 items-center gap-2.5">
      <AvatarBubble avatar={p.data.profile.avatar} size={34} />
      <div className="min-w-0">
        <p className="truncate text-[13.5px] font-semibold leading-tight text-[#2c293e]">{p.name}</p>
        <p className="truncate text-[11px] text-[#8a7960]">
          @{p.username} · Lv {p.level} {className(p.data.profile.classId)}
        </p>
      </div>
    </div>
  )
}

const MEDALS = ['/assets/8d32544f4fff6207.svg', '/assets/973c38ba66c205d3.svg', '/assets/090230f74ee6972f.svg']
const chipBtn =
  'inline-flex h-7 cursor-pointer items-center justify-center rounded-full border border-[#2c293e] px-3 text-[11.5px] font-semibold transition-all hover:-translate-y-0.5 active:scale-95'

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">
            Friends &amp; Leaderboard
          </h1>
          <p className="mt-1 text-[14.5px] text-[#66563c]">
            Build your study circle, compare weekly EXP, and keep each other’s streaks alive.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-[#2c293e] px-4 text-[13.5px] font-semibold text-[#fffbf4]">
            <img alt="" className="size-4" src="/assets/d7f157baa7c15c79.svg" />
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
            className="h-9 cursor-pointer rounded-full border-[1.5px] border-[#2c293e] px-4 text-[13.5px] font-semibold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-[#2c293e]/5"
          >
            Invite friends
          </button>
        </div>
      </div>

      {/* 2-Column Content (Figma #491:224) */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        {/* Left: Friend Lists */}
        <Card className="flex flex-col gap-5 p-6">
          <div>
            <h2 className="text-[21px] font-bold text-[#2c293e]">Friend lists</h2>
            <p className="text-[13px] text-[#8a7960]">Search classmates by username and send friend requests</p>
          </div>

          {/* Search bar */}
          <div className="relative">
            <div className="flex items-center gap-2.5">
              <label className="relative flex h-11 flex-1 items-center rounded-xl border border-[#dec89c] bg-white px-3.5 focus-within:border-[#c88d32] focus-within:ring-3 focus-within:ring-[#ffb545]/30">
                <img alt="" className="size-4 shrink-0 opacity-75" src="/assets/bd8785a2ad7b755d.svg" />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value)
                    setMsg('')
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Search by username or display name"
                  aria-label="Search by username or display name"
                  className="ml-2.5 w-full bg-transparent text-[14px] text-[#2c293e] outline-none placeholder:text-[#9c8a70]"
                />
              </label>
              <button
                type="button"
                aria-label="Send friend request"
                onClick={() => send()}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#2c293e] text-lg font-bold text-[#fffdf7] transition-all hover:bg-[#383450] active:scale-95"
              >
                +
              </button>
            </div>

            {results.length > 0 && (
              <div className="anim-card-pop absolute left-0 right-14 top-13 z-10 flex flex-col gap-1 rounded-2xl border border-[#cfa864] bg-[#fffaf0] p-2 shadow-xl">
                {results.map((p) => {
                  const rel = data.friends.includes(p.id)
                    ? 'Friends'
                    : data.outgoing.includes(p.id)
                      ? 'Requested'
                      : data.incoming.includes(p.id)
                        ? 'Accept'
                        : 'Add'
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-[#f6ead0]">
                      <Identity p={p} />
                      <button
                        type="button"
                        disabled={rel === 'Friends' || rel === 'Requested'}
                        onClick={() => send(p)}
                        className={`${chipBtn} bg-[#2c293e] text-[#fffdf7] disabled:cursor-default disabled:bg-transparent disabled:text-[#6b5c47] disabled:opacity-60`}
                      >
                        {rel}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}

            {msg && <p className="mt-2 text-[13px] font-medium text-[#755a34]">{msg}</p>}
          </div>

          {/* Pending invites */}
          <div className="rounded-2xl border border-[#e6d3ad] bg-[#fffdf7] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#2c293e]">Pending invites ({pending.length})</h3>
              {pending.length > 2 && (
                <button
                  type="button"
                  onClick={() => setAllPending((v) => !v)}
                  className="cursor-pointer text-[12px] font-semibold text-[#755a34] hover:underline"
                >
                  {allPending ? 'See less' : 'See more'}
                </button>
              )}
            </div>
            <div className="mt-3 flex flex-col gap-2.5">
              {pending.length === 0 && sent.length === 0 && (
                <p className="text-[12.5px] text-[#8a7960]">No pending invites. Search for classmates above.</p>
              )}
              {(allPending ? pending : pending.slice(0, 2)).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <Identity p={p} />
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" onClick={() => accept(p)} className={`${chipBtn} bg-[#2c293e] text-[#fffdf7]`}>
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        update((d) => void (d.incoming = d.incoming.filter((x) => x !== p.id)))
                        patchOther(p.id, (o) => void (o.outgoing = o.outgoing.filter((x) => x !== account.id)))
                      }}
                      className={`${chipBtn} bg-white text-[#2c293e]`}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
              {sent.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 opacity-80">
                  <Identity p={p} />
                  <span className="text-[11.5px] font-medium text-[#8a7960]">Request sent</span>
                </div>
              ))}
            </div>
          </div>

          {/* My Friends */}
          <div className="flex flex-1 flex-col rounded-2xl border border-[#e6d3ad] bg-[#fffdf7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-bold text-[#2c293e]">My Friends ({friends.length})</h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-pressed={unfriend}
                  onClick={() => setUnfriend((u) => !u)}
                  className={`${chipBtn} ${unfriend ? 'bg-[#2c293e] text-[#fffdf7]' : 'bg-white text-[#2c293e]'}`}
                >
                  {unfriend ? 'Done' : 'Manage'}
                </button>
                <label className="flex items-center gap-1.5 text-[12px] text-[#6b5c47]">
                  Sort:
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as typeof sort)}
                    className="cursor-pointer rounded-lg border border-[#e3cfa9] bg-white px-2 py-1 text-[12px] font-semibold text-[#2c293e] outline-none"
                  >
                    <option value="streak">Streak</option>
                    <option value="level">Level</option>
                    <option value="name">Name</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="gradey-scroll mt-3 flex max-h-[280px] flex-col gap-3 overflow-auto pr-1">
              {friends.length === 0 && (
                <p className="py-4 text-[13px] text-[#8a7960]">No friends yet — send a request to build your study circle.</p>
              )}
              {friends.map((p) => {
                const st = presence(p.data)
                return (
                  <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                    <Identity p={p} />
                    <span className="hidden sm:block">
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
                        className={`${chipBtn} border-[#b8432e] text-[#b8432e]`}
                      >
                        Remove
                      </button>
                    ) : (
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium" style={{ color: st.color }}>
                        <span className="size-2 rounded-full" style={{ background: st.dot }} />
                        {st.text}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Card>

        {/* Right: Multiplayer Leaderboard */}
        <Card className="flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-[21px] font-bold text-[#2c293e]">Multiplayer Leaderboard</h2>
              <p className="text-[13px] text-[#8a7960]">Weekly XP ranking with active streaks</p>
            </div>
            <div className="flex rounded-full border border-[#e3cfa9] bg-[#fffdf7] p-0.5">
              {(['friends', 'everyone'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setScope(s)
                    refresh()
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1 text-[12px] font-semibold capitalize transition-colors ${
                    scope === s ? 'bg-[#2c293e] text-[#fffbf4]' : 'text-[#5e4d37] hover:text-[#2c293e]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#dfcaa0]">
            <div className="grid grid-cols-[52px_minmax(0,1fr)_84px] items-center bg-[#f1dfb7] px-4 py-2.5 text-[11.5px] font-bold uppercase tracking-wider text-[#4d3c23] sm:grid-cols-[52px_minmax(0,1fr)_96px_84px]">
              <span>Rank</span>
              <span>Student</span>
              <span className="hidden text-center sm:block">Streak</span>
              <span className="text-right">Weekly XP</span>
            </div>
            <ol className="gradey-scroll max-h-[500px] divide-y divide-[#efe2c6] overflow-auto bg-[#fffdf7]">
              {board.map((p, i) => (
                <li
                  key={p.id}
                  className={`grid grid-cols-[52px_minmax(0,1fr)_84px] items-center px-4 py-3 sm:grid-cols-[52px_minmax(0,1fr)_96px_84px] ${
                    p.id === account.id ? 'bg-[#fff3d1]' : ''
                  }`}
                >
                  <span className="flex items-center justify-center">
                    {i < 3 ? (
                      <img alt={`Rank ${i + 1}`} className="size-8" src={MEDALS[i]} />
                    ) : (
                      <span className="text-[13.5px] font-bold tabular-nums text-[#2c293e]">{i + 1}</span>
                    )}
                  </span>
                  <Identity p={p} />
                  <span className="hidden justify-center sm:flex">
                    <StreakTag days={p.streak} />
                  </span>
                  <span className="text-right text-[13px] font-bold tabular-nums text-[#2c293e]">
                    {p.weekly.toLocaleString()} XP
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>
    </PageWrap>
  )
}
