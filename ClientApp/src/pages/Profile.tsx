import { useState } from 'react'
import { CharacterSprite } from '../components/Character'
import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { Btn, Card, CountPill, PageWrap, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { addDays, formatDate, formatTime, monthName, today } from '../lib/dates'
import { achievements, className, formatGrade, highestGrade, overallAverage, stats, streak } from '../lib/game'
import { tr, trn, type Text } from '../lib/i18n'
import type { Activity, CoverTheme, Page } from '../lib/types'
import { AchievementsBoard } from './Achievements'

const BIO_MAX = 300

const COVER_STYLES: Record<CoverTheme, { label: Text; img?: string }> = {
  meadow: { label: 'Castle Meadow' },
  frost: { label: 'Frost Kingdom', img: '/assets/db12b0d9b87614b5-hq.webp' },
  ember: { label: 'Ember Realm', img: '/assets/5931d065a30ed555-hq.webp' },
  starfall: { label: 'Starfall Isle', img: '/assets/a8f7c18170e2140b-hq.webp' },
}
const KINDS = {
  all: 'All',
  journey: 'Journey',
  quest: 'Quests',
  todo: 'Tasks',
  subject: 'Subjects',
  social: 'Friends',
  profile: 'Profile',
} satisfies Record<Activity['kind'] | 'all', Text>

const COVER_ORDER: CoverTheme[] = ['meadow', 'frost', 'ember', 'starfall']

function YearlyHeatmap({ map }: { map: Record<string, number> }) {
  const weeks = 26
  const end = today()
  const weekday = (new Date(end).getUTCDay() + 6) % 7
  const start = addDays(end, -weekday - (weeks - 1) * 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const k = addDays(start, i)
    return { k, n: map[k] ?? 0, future: k > end }
  })
  /** The month of a column's first day, when the column before it starts in another month. */
  const monthLabel = (col: number) => {
    const month = (c: number) => Number(cells[c * 7].k.slice(5, 7))
    return col === 0 || month(col) !== month(col - 1) ? monthName(month(col)) : ''
  }

  const total = Object.values(map).reduce((a, b) => a + b, 0)
  const shade = (n: number) =>
    n === 0 ? '#f5ecd8' : n < 2 ? '#ffe59c' : n < 4 ? '#ffc14d' : n < 7 ? '#f78c28' : '#d95314'

  return (
    <div className="vstack gap-3">
      <div className="heatmap">
        {/* Month headers */}
        <div className="heatmap-months">
          {Array.from({ length: weeks }, (_, col) => (
            <span key={col}>{monthLabel(col)}</span>
          ))}
        </div>
        <div className="d-flex gap-2">
          <div className="heatmap-days">
            <span>{tr('Mon')}</span>
            <span>{tr('Wed')}</span>
            <span>{tr('Fri')}</span>
          </div>
          <div className="heatmap-cells">
            {cells.map((c) => (
              <span
                key={c.k}
                title={`${formatDate(c.k)} · ${trn(c.n, '{n} activity', '{n} activities')}`}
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
        <span>{trn(total, '{n} recorded study activity', '{n} recorded study activities')}</span>
        <span className="d-flex align-items-center gap-1">
          {tr('Less')}{' '}
          {[0, 1, 3, 5, 8].map((n) => (
            <span key={n} className="heatmap-cell" style={{ background: shade(n) }} />
          ))}{' '}
          {tr('More')}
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
  const [actFilter, setActFilter] = useState<keyof typeof KINDS>('all')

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
    toast(tr('Cover switched to {cover}', { cover: tr(COVER_STYLES[next].label) }))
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
                  {tr('Level {n}', { n: s.level })} {className(data.profile.classId)}
                </div>
                <h1 className="mt-2 text-truncate">{data.profile.displayName}</h1>
                <p className="fw-medium text-body-secondary">
                  @{account.username} ·{' '}
                  {tr('Joined {date} · {n}-day streak', { date: formatDate(account.createdAt), n: streak(data.heatmap) })}
                </p>
              </div>
            </div>

            {/* Cover & profile actions */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Btn v="ghost" onClick={cycleCover}>
                {tr('Change cover')}
              </Btn>
              <Btn v="ghost" onClick={() => onNavigate('customize')}>
                {tr('Customize')}
              </Btn>
              <Btn v="dark" onClick={() => onNavigate('settings')}>
                {tr('Edit profile')}
              </Btn>
            </div>
          </div>
        </div>

        {/* Summary KPIs + Section Tabs Bar (Figma #363:80) */}
        <div className="card-body d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 border-top py-3">
          <div className="d-flex align-items-center gap-3 gap-sm-4">
            <div>
              <p className="h3">{data.subjects.length}</p>
              <p className="small text-body-tertiary">{tr('Subjects enrolled')}</p>
            </div>
            <div className="vr" />
            <div>
              <p className="h3">{formatGrade(avg, data.settings.gradeSystem)}</p>
              <p className="small text-body-tertiary">{tr('Average grade')}</p>
            </div>
            <div className="vr" />
            <div>
              <p className="h3 text-success">{formatGrade(hi, data.settings.gradeSystem)}</p>
              <p className="small text-body-tertiary">{tr('Highest grade')}</p>
            </div>
          </div>

          <div className="nav nav-pills align-self-start align-self-md-center rounded-2 border bg-body-secondary p-1">
            {(
              [
                ['overview', tr('Overview')],
                ['achievements', tr('Achievements')],
                ['activity', tr('Activity')],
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
              title={tr('About me')}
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
                    {data.profile.bio ? tr('Edit bio') : tr('+ Add bio')}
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
                  placeholder={tr('Share a little about yourself, what you’re learning, or what inspires you…')}
                  className="form-control"
                />
                <div className="d-flex align-items-center justify-content-between mt-2">
                  <span className={`small ${bio.length >= BIO_MAX ? 'text-danger' : 'text-body-tertiary'}`}>
                    {bio.length}/{BIO_MAX}
                  </span>
                  <div className="d-flex gap-2">
                    <Btn v="ghost" size="sm" onClick={() => setEditingBio(false)}>
                      {tr('Cancel')}
                    </Btn>
                    <Btn
                      size="sm"
                      onClick={() => {
                        update((d) => {
                          d.profile.bio = bio.trim()
                          log(d, tr('Updated bio'), 'profile')
                        })
                        setEditingBio(false)
                        toast(tr('Bio saved'))
                      }}
                    >
                      {tr('Save bio')}
                    </Btn>
                  </div>
                </div>
              </div>
            ) : (
              <p className="profile-bio text-break text-body-secondary">
                {data.profile.bio || tr('Share a little about yourself, what you’re learning, or what inspires you.')}
              </p>
            )}
          </Card>

          {/* Achievement Showcase (Figma #364:72 — 3 featured milestones + pinned badges) */}
          <Card bodyClassName="vstack gap-4">
            <SectionTitle
              title={tr('Achievement showcase')}
              sub={tr('Milestones from your learning adventure, all in one place.')}
              right={
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <CountPill>{tr('3 featured milestones')}</CountPill>
                  <Btn v="ghost" size="sm" onClick={() => setTab('achievements')}>
                    {tr('View all →')}
                  </Btn>
                </div>
              }
            />

            <div className="row row-cols-1 row-cols-md-3 g-3">
              <div className="col">
                <div className="milestone milestone-gold">
                  <p className="eyebrow">{tr('High Scorer')}</p>
                  <p className="h3 my-2">
                    {hi != null ? tr('{grade} highest', { grade: formatGrade(hi, data.settings.gradeSystem) }) : tr('No scores yet')}
                  </p>
                  <p className="small">{tr('Keep reaching for your personal best.')}</p>
                </div>
              </div>
              <div className="col">
                <div className="milestone milestone-green">
                  <p className="eyebrow">{tr('Curious Explorer')}</p>
                  <p className="h3 my-2">
                    {trn(data.subjects.length, '{n} subject enrolled', '{n} subjects enrolled')}
                  </p>
                  <p className="small">{tr('A little curiosity opens a lot of doors.')}</p>
                </div>
              </div>
              <div className="col">
                <div className="milestone milestone-violet">
                  <p className="eyebrow">{tr('Adventurer Rank')}</p>
                  <p className="h3 my-2">
                    {tr('Level {n}', { n: s.level })} {className(data.profile.classId)}
                  </p>
                  <p className="small">{tr('{exp} total EXP earned so far.', { exp: data.exp })}</p>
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
                      <p className="small text-body-tertiary">{tr('Pinned badge')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Learning activity · yearly heatmap (Figma #365:77) */}
          <Card bodyClassName="vstack gap-3">
            <SectionTitle title={tr('Learning activity')} sub={tr('Your progress throughout the journey.')} />
            <YearlyHeatmap map={data.heatmap} />
          </Card>
        </div>
      )}

      {tab === 'achievements' && <AchievementsBoard />}

      {tab === 'activity' && (
        <Card bodyClassName="vstack gap-3">
          <SectionTitle
            title={tr('Journey activity log')}
            sub={tr('Every completed level, study submission, daily quest, and milestone.')}
            right={<CountPill>{trn(filteredActivity.length, '{n} entry', '{n} entries')}</CountPill>}
          />
          <div className="d-flex flex-wrap gap-2">
            {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActFilter(k)}
                className={`btn btn-sm rounded-pill ${actFilter === k ? 'btn-dark' : 'btn-light'}`}
              >
                {tr(KINDS[k])}
              </button>
            ))}
          </div>

          <ol className="list-unstyled">
            {filteredActivity.length === 0 && (
              <p className="py-4 text-body-tertiary">{tr('No activity logged in this category yet.')}</p>
            )}
            {filteredActivity.map((a, i) => {
              const day = formatDate(a.date)
              const showDay = i === 0 || formatDate(filteredActivity[i - 1].date) !== day
              return (
                <li key={a.id}>
                  {showDay && <p className={`eyebrow mb-1 ${i === 0 ? '' : 'mt-3'}`}>{day}</p>}
                  <div className="activity-entry d-flex align-items-baseline gap-3 ps-3 py-1">
                    <span className="activity-time small text-body-tertiary">
                      {formatTime(a.date)}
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
