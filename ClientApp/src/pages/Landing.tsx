import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import LanguageSwitch from '../components/LanguageSwitch'
import { useApp } from '../lib/AppContext'
import { tr } from '../lib/i18n'

export default function Landing() {
  const { go, account, data } = useApp()

  const toAuth = (mode: 'signin' | 'signup') => {
    sessionStorage.setItem('gradey:authMode', mode)
    go('auth')
  }

  return (
    <div className="amber-page d-flex flex-column">
      {/* Warm cream header with patrolling pixel sprites */}
      <header className="amber-header navbar flex-nowrap gap-3 px-3 px-sm-4 px-xl-5">
        <Wordmark />

        <div aria-hidden className="landing-patrol d-none d-md-block">
          <img src="/images/landing/walker-boy.gif" alt="" height={56} className="pixelated animate-patrol-boy" />
          <img src="/images/landing/walker-girl.gif" alt="" height={60} className="pixelated animate-patrol-girl" />
        </div>

        <nav className="d-flex flex-shrink-0 align-items-center gap-2">
          {!account && <LanguageSwitch />}
          {account && data ? (
            <button
              type="button"
              onClick={() => go(data.profile.classId ? data.settings.startupPage : 'class')}
              className="btn btn-dark btn-lg"
            >
              {tr('Open Gradey →')}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => toAuth('signin')} className="btn btn-outline-dark btn-lg">
                {tr('Sign in')}
              </button>
              <button type="button" onClick={() => toAuth('signup')} className="btn btn-primary btn-lg">
                {tr('Sign up')}
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Main amber hero stage */}
      <main className="position-relative flex-grow-1 d-flex align-items-center justify-content-center overflow-hidden px-3 py-5">
        <div className="amber-backdrop">
          <Stage w={1440} h={960}>
            <AmberLayers />
          </Stage>
        </div>

        {/* Subtle winding dotted path */}
        <svg aria-hidden viewBox="0 0 1440 868" fill="none" className="landing-trail" preserveAspectRatio="xMidYMid slice">
          <path
            d="M 795 162 C 770 232, 628 214, 622 292 C 618 355, 765 398, 822 478 C 878 556, 800 622, 898 666 C 986 704, 1030 712, 1054 762"
            stroke="#7d5824"
            strokeOpacity="0.48"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="6 11"
            className="anim-path-flow"
          />
        </svg>

        {/* Left tilted overall grade card */}
        <div aria-hidden className="landing-float d-none d-xl-block" style={{ left: -32, top: '10%' }}>
          <div className="anim-float-slow">
            <div style={{ transform: 'rotate(-10deg) scale(0.92)' }}>
              <ProgressGlance compact />
            </div>
          </div>
        </div>

        {/* Bottom-left XP chip */}
        <div aria-hidden className="landing-float d-none d-lg-block" style={{ left: '12%', bottom: '11%' }}>
          <div className="anim-float-alt">
            <div style={{ transform: 'rotate(-8deg)' }}>
              <XpChip />
            </div>
          </div>
        </div>

        {/* Floating milestone badges */}
        <img
          src="/images/landing/milestone-medal.svg"
          alt=""
          aria-hidden
          width={112}
          className="landing-float anim-hex-float d-none d-lg-block"
          style={{ left: '56%', top: '4%' }}
        />
        <img
          src="/images/landing/milestone-lightbulb.svg"
          alt=""
          aria-hidden
          width={108}
          className="landing-float anim-hex-float d-none d-lg-block"
          style={{ right: '3%', top: '28%', animationDelay: '-1.8s' }}
        />
        <img
          src="/images/landing/milestone-quiz.svg"
          alt=""
          aria-hidden
          width={120}
          className="landing-float anim-hex-float d-none d-lg-block"
          style={{ right: '10%', bottom: '4%', animationDelay: '-3.1s' }}
        />

        {/* Hero Copy */}
        <section className="landing-hero anim-stagger text-center">
          <h1>
            {tr('Make every grade')}
            <br />
            {tr('feel like')} <span className="text-light">{tr('progress.')}</span>
          </h1>
          <p className="landing-lead mx-auto mt-4">
            {tr('Gradey turns assignments, self-paced study journeys, and daily focus wins into a clear path forward—so you always know what to do next.')}
          </p>
          <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-4 pt-2">
            <button
              type="button"
              onClick={() => (account && data ? go(data.profile.classId ? data.settings.startupPage : 'class') : toAuth('signup'))}
              className="btn btn-dark btn-lg shadow px-4 py-3"
            >
              {tr('Start Leveling UP!')}
            </button>
            {!account && (
              <button type="button" onClick={() => toAuth('signin')} className="btn btn-light btn-lg px-4 py-3">
                {tr('I already have an account')}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
