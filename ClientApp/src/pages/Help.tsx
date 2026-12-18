import { useState } from 'react'
import { Card, PageWrap } from '../components/ui'
import { useUser } from '../lib/AppContext'
import { tr, type Text } from '../lib/i18n'

export const SUPPORT_EMAIL = 'gradey.support@gmail.com'

const FAQ: { q: Text; a: Text }[] = [
  {
    q: 'Are my uploaded files and answers automatically checked?',
    a: 'No — Gradey does not automatically check or grade submitted files, written answers, or source links. Submissions work on an honor system so you can track your own study progress, so please make sure everything you upload is genuine and directly related to the lesson.',
  },
  {
    q: 'How are my grades calculated mid-semester?',
    a: 'Every score counts from a base of 50 (score ÷ total × 50 + 50), so 40/50 is 90%. Scores in a requirement count equally, and requirements add up by weight inside each part of your formula: Minor is 70% class standing and 30% exam, Major is 60/40, and Custom is up to you. Anything not graded yet is skipped, so it does not pull your standing down.',
  },
  {
    q: 'Why did I earn 0 XP after checking off to-do items?',
    a: 'To-do items track your planning and fill your study heatmap, while EXP comes from focus sessions (more for longer ones, plus a bonus for Daily Quests), completed Gradey Journey levels (+4 EXP, +7 EXP final stage), and claimed Achievements.',
  },
  {
    q: 'How do I customize my character avatar?',
    a: 'Open More Options → Customize character. Mix and match body, hair, and clothes with live Idle, Run, and Jump previews, then save.',
  },
  {
    q: 'How does Smart Suggestion calculate required scores?',
    a: 'It works backward through your formula from the target goal in Academic Preferences to the score you need on each ungraded item. When only one item is left, Grades also shows what you need to pass.',
  },
  {
    q: 'How do friend requests work?',
    a: 'Search a classmate’s username in Friends & Leaderboard and press +. Once they accept from Pending invites, you’ll appear on each other’s Study Circle leaderboard.',
  },
]

const TOPICS: Text[] = [
  'Gradey Journey & EXP',
  'Grade Calculation Issue',
  'Account & Login',
  'Friends & Leaderboard',
  'Feature Request',
  'Other Feedback',
]

export default function Help() {
  const { account, toast } = useUser()
  const [open, setOpen] = useState(0)
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState<string>(TOPICS[0])
  const [desc, setDesc] = useState('')

  const list = FAQ.filter((f) => !q.trim() || (tr(f.q) + tr(f.a)).toLowerCase().includes(q.trim().toLowerCase()))

  const send = () => {
    const body = `${desc}\n\n— Sent from Gradey by @${account.username} (${account.email})`
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[Gradey] ${topic}`)}&body=${encodeURIComponent(body)}`
    toast(tr('Opening your email app…'))
  }

  return (
    <PageWrap>
      <div>
        <h1>{tr('Help & Support')}</h1>
        <p className="mt-1 text-body-secondary">{tr('Find quick answers or reach out directly to the Gradey team.')}</p>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <Card bodyClassName="vstack gap-3">
            <h2>{tr('Frequently Asked Questions')}</h2>
            <div className="input-group">
              <span className="input-group-text">
                <img alt="" width={16} height={16} src="/assets/bd8785a2ad7b755d.svg" />
              </span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={tr('Search help topics…')}
                aria-label={tr('Search help topics')}
                className="form-control"
              />
            </div>

            {list.length === 0 && (
              <p className="text-body-tertiary">{tr('No answers match “{query}”. Send us a message on the right.', { query: q })}</p>
            )}
            <div className="accordion">
              {list.map((f) => {
                const i = FAQ.indexOf(f)
                const on = open === i
                return (
                  <div key={f.q} className={`accordion-item ${on ? 'open' : ''}`}>
                    <h3 className="accordion-header">
                      <button
                        type="button"
                        aria-expanded={on}
                        onClick={() => setOpen(on ? -1 : i)}
                        className={`accordion-button ${on ? '' : 'collapsed'}`}
                      >
                        {tr(f.q)}
                      </button>
                    </h3>
                    {on && <p className="accordion-body text-body-secondary anim-accordion-in">{tr(f.a)}</p>}
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        <div className="col-lg-5">
          <Card bodyClassName="vstack gap-3">
            <h2>{tr('Report an Issue')}</h2>
            <div>
              <label htmlFor="help-topic" className="form-label">
                {tr('Topic')}
              </label>
              <select id="help-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="form-select">
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {tr(t)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="help-description" className="form-label">
                {tr('Description')}
              </label>
              <textarea
                id="help-description"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                rows={6}
                placeholder={tr('Describe what happened or share a suggestion…')}
                className="form-control"
              />
            </div>
            <button type="button" disabled={!desc.trim()} onClick={send} className="btn btn-dark btn-lg w-100">
              {tr('Send Message')}
            </button>
            <p className="text-center small text-body-tertiary">
              {tr('Or email us at')}{' '}
              <a className="fw-semibold" href={`mailto:${SUPPORT_EMAIL}`}>
                {SUPPORT_EMAIL}
              </a>
            </p>
          </Card>
        </div>
      </div>
    </PageWrap>
  )
}
