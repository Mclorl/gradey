import { useMemo, useState } from 'react'
import { CharacterSprite } from '../components/Character'
import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { Btn, Card, CountPill, PageWrap, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { dayKey } from '../lib/db'
import { achievements, className, formatDate, formatGrade, highestGrade, overallAverage, stats, streak } from '../lib/game'
import type { CoverTheme, Page } from '../lib/types'
import { AchievementsBoard } from './Achievements'

const BIO_MAX = 300

const COVER_STYLES: Record<CoverTheme, { label: string; img?: string }> = {
  meadow: { label: 'Castle Meadow' },
  frost: { label: 'Frost Kingdom', img: '/assets/db12b0d9b87614b5-hq.webp' },
  ember: { label: 'Ember Realm', img: '/assets/5931d065a30ed555-hq.webp' },
  starfall: { label: 'Starfall Isle', img: '/assets/a8f7c18170e2140b-hq.webp' },
}
const COVER_ORDER: CoverTheme[] = ['meadow', 'frost', 'ember', 'starfall']

function YearlyHeatmap({ map }: { map: Record<string, number> }) {
  const weeks = 26
  const { cells, months } = useMemo(() => {
    const end = new Date()
    const start = new Date(end)
    start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7)
    const out: { k: string; n: number; future: boolean }[] = []
    const mLabels: { col: number; label: string }[] = []
    const d = new Date(start)
    let lastMonth = -1
    for (let i = 0; i < weeks * 7; i++) {
      if (i % 7 === 0 && d.getMonth() !== lastMonth) {
        mLabels.push({ col: Math.floor(i / 7), label: d.toLocaleString('en-US', { month: 'short' }) })
        lastMonth = d.getMonth()
      }
      out.push({ k: dayKey(d), n: map[dayKey(d)] ?? 0, future: d > end })
      d.setDate(d.getDate() + 1)
    }
    return { cells: out, months: mLabels }
  }, [map])

  const total = Object.values(map).reduce((a, b) => a + b, 0)
  const shade = (n: number) =>
    n === 0 ? '#f5ecd8' : n < 2 ? '#ffe59c' : n < 4 ? '#ffc14d' : n < 7 ? '#f78c28' : '#d95314'

  return (
    <div className="vstack gap-3">
      <div className="heatmap">
        {/* Month headers */}
        <div className="heatmap-months">
          {Array.from({ length: weeks }, (_, col) => {
            const found = months.find((m) => m.col === col)
            return <span key={col}>{found ? found.label : ''}</span>
          })}
        </div>
        <div className="d-flex gap-2">
          <div className="heatmap-days">
            <span>Mon</span>
            <span>Wed</span>
            <span>Fri</span>
          </div>
          <div className="heatmap-cells">
            {cells.map((c) => (
              <span
                key={c.k}
                title={`${formatDate(c.k)} · ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`}
                className="heatmap-cell"
                style={{
                  background: c.future ? 'transparent' : shade(c.n),
                  borderColor: c.future ? 'transparent' : undefined,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 small text-body-secondary">
        <span>{total} recorded study activities · {new Date().getFullYear()}</span>
        <span className="d-flex align-items-center gap-1">
          Less{' '}
          {[0, 1, 3, 5, 8].map((n) => (
            <span key={n} className="heatmap-cell" style={{ background: shade(n) }} />
          ))}{' '}
          More
        </span>
      </div>
    </div>
  )
}

export default function Profile({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, allData, account, update, toast } = useUser()
  const [tab, setTab] = useState<'overview' | 'achievements' | 'activity'>('overview')
  const [bio, setBio] = useState(data.profile.bio)
  const [editingBio, setEditingBio] = useState(false)
  const [actFilter, setActFilter] = useState<string>('all')

  const s = stats(data.exp)
  const avg = overallAverage(data.subjects)
  const hi = highestGrade(data.subjects)
  const ach = achievements(allData)
  const showcase = ach.filter((a) => data.profile.showcase.includes(a.id) && a.earned)
  const coverKey: CoverTheme = data.profile.coverTheme ?? 'meadow'
  const cover = COVER_STYLES[coverKey]

  const cycleCover = () => {
    const next = COVER_ORDER[(COVER_ORDER.indexOf(coverKey) + 1) % COVER_ORDER.length]
    update((d) => {
      d.profile.coverTheme = next
    })
    toast(`Cover switched to ${COVER_STYLES[next].label}`)
  }

  const filteredActivity = data.activity.filter((a) => actFilter === 'all' || a.kind === actFilter)

  return (
    <PageWrap>
      {/* Profile Castle Cover Hero (Figma #359:491) */}
      <section className="card overflow-hidden">
        {/* Cover banner */}
        <div className={`profile-cover profile-cover-${coverKey} p-4`}>
          {cover.img ? (
            <img alt="" src={cover.img} className="profile-cover-art" />
          ) : (
            <PixelLandscape a={ABOUT_LANDSCAPE} opacity={0.85} />
          )}

          <div className="position-relative d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
            {/* Identity */}
            <div className="d-flex flex-column flex-sm-row align-items-sm-end gap-3">
              <div className="profile-portrait">
                <CharacterSprite avatar={data.profile.avatar} pose="idle" />
              </div>
              <div className="overflow-hidden">
                <div data-bs-theme="dark" className="badge rounded-pill bg-dark eyebrow">
                  Level {s.level} {className(data.profile.classId)}
                </div>
                <h1 className="mt-2 text-truncate">{data.profile.displayName}</h1>
                <p className="fw-medium text-body-secondary">
                  @{account.username} · Joined {formatDate(account.createdAt)} · {streak(data.heatmap)}-day streak
                </p>
              </div>
            </div>

            {/* Cover & profile actions */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Btn v="ghost" onClick={cycleCover}>
                Change cover
              </Btn>
              <Btn v="ghost" onClick={() => onNavigate('customize')}>
                Customize
              </Btn>
              <Btn v="dark" onClick={() => onNavigate('settings')}>
                Edit profile
              </Btn>
            </div>
          </div>
        </div>

        {/* Summary KPIs + Section Tabs Bar (Figma #363:80) */}
        <div className="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 border-top py-3">
          <div className="d-flex align-items-center gap-3 gap-sm-4">
            <div>
              <p className="h3">{data.subjects.length}</p>
              <p className="small text-body-tertiary">Subjects enrolled</p>
            </div>
            <div className="vr" />
            <div>
              <p className="h3">{formatGrade(avg, data.settings.gradeSystem)}</p>
              <p className="small text-body-tertiary">Average grade</p>
            </div>
            <div className="vr" />
            <div>
              <p className="h3 text-success">{formatGrade(hi, data.settings.gradeSystem)}</p>
              <p className="small text-body-tertiary">Highest grade</p>
            </div>
          </div>

          <div className="nav nav-pills align-self-start align-self-md-center rounded-2 border bg-body-secondary p-1">
            {(
              [
                ['overview', 'Overview'],
                ['achievements', 'Achievements'],
                ['activity', 'Activity'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={`nav-link ${tab === id ? 'active' : ''}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="vstack gap-4">
          {/* Bio · About me (Figma #365:71) */}
          <Card bodyClassName="vstack gap-3">
            <SectionTitle
              title="About me"
              right={
                !editingBio && (
                  <Btn
                    v={data.profile.bio ? 'ghost' : 'primary'}
                    size="sm"
                    onClick={() => {
                      setBio(data.profile.bio)
                      setEditingBio(true)
                    }}
                  >
                    {data.profile.bio ? 'Edit bio' : '+ Add bio'}
                  </Btn>
                )
              }
            />
            {editingBio ? (
              <div>
                <textarea
                  autoFocus
                  value={bio}
                  maxLength={BIO_MAX}
                  onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                  rows={4}
                  placeholder="Share a little about yourself, what you’re learning, or what inspires you…"
                  className="form-control"
                />
                <div className="d-flex align-items-center justify-content-between mt-2">
                  <span className={`small ${bio.length >= BIO_MAX ? 'text-danger' : 'text-body-tertiary'}`}>
                    {bio.length}/{BIO_MAX}
                  </span>
                  <div className="d-flex gap-2">
                    <Btn v="ghost" size="sm" onClick={() => setEditingBio(false)}>
                      Cancel
                    </Btn>
                    <Btn
                      size="sm"
                      onClick={() => {
                        update((d) => {
                          d.profile.bio = bio.trim()
                          log(d, 'Updated bio', 'profile')
                        })
                        setEditingBio(false)
                        toast('Bio saved')
                      }}
                    >
                      Save bio
                    </Btn>
                  </div>
                </div>
              </div>
            ) : (
              <p className="profile-bio text-break text-body-secondary">
                {data.profile.bio || 'Share a little about yourself, what you’re learning, or what inspires you.'}
              </p>
            )}
          </Card>

          {/* Achievement Showcase (Figma #364:72 — 3 featured milestones + pinned badges) */}
          <Card bodyClassName="vstack gap-4">
            <SectionTitle
              title="Achievement showcase"
              sub="Milestones from your learning adventure, all in one place."
              right={
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <CountPill>3 featured milestones</CountPill>
                  <Btn v="ghost" size="sm" onClick={() => setTab('achievements')}>
                    View all →
                  </Btn>
                </div>
              }
            />

            <div className="row row-cols-1 row-cols-md-3 g-3">
              <div className="col">
                <div className="milestone milestone-gold">
                  <p className="eyebrow">High Scorer</p>
                  <p className="h3 my-2">
                    {hi != null ? `${formatGrade(hi, data.settings.gradeSystem)} highest` : 'No scores yet'}
                  </p>
                  <p className="small">Keep reaching for your personal best.</p>
                </div>
              </div>
              <div className="col">
                <div className="milestone milestone-green">
                  <p className="eyebrow">Curious Explorer</p>
                  <p className="h3 my-2">
                    {data.subjects.length} subject{data.subjects.length === 1 ? '' : 's'} enrolled
                  </p>
                  <p className="small">A little curiosity opens a lot of doors.</p>
                </div>
              </div>
              <div className="col">
                <div className="milestone milestone-violet">
                  <p className="eyebrow">Adventurer Rank</p>
                  <p className="h3 my-2">
                    Level {s.level} {className(data.profile.classId)}
                  </p>
                  <p className="small">{data.exp} total EXP earned so far.</p>
                </div>
              </div>
            </div>

            {showcase.length > 0 && (
              <div className="d-flex flex-wrap gap-3 border-top pt-3">
                {showcase.map((a) => (
                  <div key={a.id} className="d-flex align-items-center gap-3 rounded-2 border bg-body-tertiary px-3 py-2">
                    <img alt="" width={40} height={40} className="pixelated" src={a.icon} />
                    <div>
                      <p className="fw-bold">{a.name}</p>
                      <p className="small text-body-tertiary">Pinned badge</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Learning activity · yearly heatmap (Figma #365:77) */}
          <Card bodyClassName="vstack gap-3">
            <SectionTitle title="Learning activity" sub="Your progress throughout the journey." />
            <YearlyHeatmap map={data.heatmap} />
          </Card>
        </div>
      )}

      {tab === 'achievements' && <AchievementsBoard />}

      {tab === 'activity' && (
        <Card bodyClassName="vstack gap-3">
          <SectionTitle
            title="Journey activity log"
            sub="Every completed level, study submission, daily quest, and milestone."
            right={<CountPill>{filteredActivity.length} entries</CountPill>}
          />
          <div className="d-flex flex-wrap gap-2">
            {['all', 'journey', 'quest', 'todo', 'subject', 'social', 'profile'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActFilter(k)}
                className={`btn btn-sm rounded-pill text-capitalize ${actFilter === k ? 'btn-dark' : 'btn-light'}`}
              >
                {k}
              </button>
            ))}
          </div>

          <ol className="list-unstyled">
            {filteredActivity.length === 0 && (
              <p className="py-4 text-body-tertiary">No activity logged in this category yet.</p>
            )}
            {filteredActivity.map((a, i) => {
              const day = formatDate(a.date)
              const showDay = i === 0 || formatDate(filteredActivity[i - 1].date) !== day
              return (
                <li key={a.id}>
                  {showDay && <p className={`eyebrow mb-1 ${i === 0 ? '' : 'mt-3'}`}>{day}</p>}
                  <div className="activity-entry d-flex align-items-baseline gap-3 ps-3 py-1">
                    <span className="activity-time small text-body-tertiary">
                      {new Date(a.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    <span className="fw-medium">{a.text}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </PageWrap>
  )
}
