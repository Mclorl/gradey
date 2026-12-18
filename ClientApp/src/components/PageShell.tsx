import type { ReactNode } from 'react'
import { tr } from '../lib/i18n'
import { STAGE_NAMES, type Level } from '../data/levels'

export default function PageShell({
  level,
  subjectLabel,
  topic,
  onBack,
  children,
}: {
  level: Level
  subjectLabel?: string
  topic?: string
  onBack: () => void
  children: ReactNode
}) {
  return (
    <div className="level-page">
      <div className="level-page-content vstack gap-3 px-3 py-4 anim-page-in">
        <button type="button" onClick={onBack} className="btn btn-light align-self-start d-inline-flex align-items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
          {tr('Back to Journey Map')}
        </button>

        <section className="card card-accent overflow-hidden">
          <header className="card-header d-flex flex-wrap align-items-start justify-content-between gap-3 bg-primary-subtle">
            <div className="level-page-heading">
              <div className="eyebrow d-flex flex-wrap gap-2">
                <span>{tr('Stage · {stage}', { stage: tr(STAGE_NAMES[level.stage]) })}</span>
                {subjectLabel && (
                  <>
                    <span>·</span>
                    <span>{subjectLabel}</span>
                  </>
                )}
              </div>
              <p className="font-zilla mt-1 fs-6 text-body-secondary">{level.heading}</p>
              <h1 className="font-zilla">{level.topic.replace(/:$/, '')}</h1>
              <p className="mt-1 text-body-secondary">{level.task}</p>
              {topic && (
                <p className="badge text-wrap text-start mt-2 border bg-body-tertiary text-body-secondary">
                  {tr('Target Topic:')} <span className="text-body">{topic}</span>
                </p>
              )}
            </div>
            <div className="d-flex align-items-center gap-2 rounded-2 border border-success-subtle bg-success-subtle px-3 py-2">
              <img alt="" src="/assets/d70eb.svg" width={28} height={28} />
              <span className="fs-5 fw-bold text-success">+{level.exp} EXP</span>
            </div>
          </header>
          <div className="card-body">{children}</div>
        </section>
      </div>
    </div>
  )
}
