import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import { useApp } from '../lib/AppContext'

export default function Landing() {
  const { go, account, data } = useApp()

  const toAuth = (mode: 'signin' | 'signup') => {
    sessionStorage.setItem('gradey:authMode', mode)
    go('auth')
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden bg-[#f9ae24]">
      {/* Warm cream header with patrolling pixel sprites */}
      <header className="relative z-20 flex h-[84px] shrink-0 items-center justify-between gap-4 border-b border-[#ebc87c]/70 bg-[#fff3d1] px-5 sm:px-8 lg:px-12">
        <Wordmark />

        <div aria-hidden className="pointer-events-none relative mx-4 hidden h-full flex-1 overflow-hidden md:block">
          <img
            src="/images/landing/walker-boy.gif"
            alt=""
            className="pixelated animate-patrol-boy absolute bottom-1.5 h-[56px] w-auto select-none"
          />
          <img
            src="/images/landing/walker-girl.gif"
            alt=""
            className="pixelated animate-patrol-girl absolute bottom-1.5 h-[60px] w-auto select-none"
          />
        </div>

        <nav className="relative z-10 flex shrink-0 items-center gap-3">
          {account && data ? (
            <button
              type="button"
              onClick={() => go(data.profile.classId ? data.settings.startupPage : 'class')}
              className="h-11 cursor-pointer rounded-xl bg-[#2c293e] px-5 text-[14px] font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#383450] active:scale-[0.98]"
            >
              Open Gradey →
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => toAuth('signin')}
                className="h-11 cursor-pointer rounded-xl border border-[#2c293e] bg-transparent px-5 text-[14px] font-semibold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-[#2c293e] hover:text-[#fff3d1] active:scale-[0.98]"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => toAuth('signup')}
                className="h-11 cursor-pointer rounded-xl bg-[#ffb545] px-5 text-[14px] font-semibold text-[#2c293e] shadow-[0_3px_10px_rgba(247,125,49,0.22)] transition-all hover:-translate-y-0.5 hover:bg-[#ffc05c] active:scale-[0.98]"
              >
                Sign up
              </button>
            </>
          )}
        </nav>
      </header>

      {/* Main amber hero stage */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-16">
        <div className="absolute inset-0 overflow-hidden">
          <Stage w={1440} h={960}>
            <AmberLayers />
          </Stage>
        </div>

        {/* Subtle winding dotted path */}
        <svg
          aria-hidden
          viewBox="0 0 1440 868"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
          preserveAspectRatio="xMidYMid slice"
        >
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
        <div aria-hidden className="pointer-events-none absolute -left-8 top-[10%] z-10 hidden xl:block">
          <div className="anim-float-slow">
            <div className="-rotate-[10deg] scale-[0.92]">
              <ProgressGlance compact />
            </div>
          </div>
        </div>

        {/* Bottom-left XP chip */}
        <div aria-hidden className="pointer-events-none absolute bottom-[11%] left-[12%] z-10 hidden lg:block">
          <div className="anim-float-alt">
            <div className="-rotate-[8deg]">
              <XpChip />
            </div>
          </div>
        </div>

        {/* Floating milestone badges */}
        <img
          src="/images/landing/milestone-medal.svg"
          alt=""
          aria-hidden
          className="anim-hex-float pointer-events-none absolute left-[56%] top-[4%] z-10 hidden w-[112px] select-none lg:block"
        />
        <img
          src="/images/landing/milestone-lightbulb.svg"
          alt=""
          aria-hidden
          className="anim-hex-float pointer-events-none absolute right-[3%] top-[28%] z-10 hidden w-[108px] select-none lg:block"
          style={{ animationDelay: '-1.8s' }}
        />
        <img
          src="/images/landing/milestone-quiz.svg"
          alt=""
          aria-hidden
          className="anim-hex-float pointer-events-none absolute bottom-[4%] right-[10%] z-10 hidden w-[120px] select-none lg:block"
          style={{ animationDelay: '-3.1s' }}
        />

        {/* Hero Copy */}
        <section className="anim-stagger relative z-20 mx-auto flex max-w-[740px] flex-col items-center text-center">
          <h1 className="text-[44px] font-extrabold leading-[1.05] tracking-[-0.035em] text-[#29263c] drop-shadow-[0_2px_10px_rgba(255,244,214,0.35)] sm:text-[62px] lg:text-[74px]">
            Make every grade
            <br />
            feel like <span className="text-[#fffaf0]">progress.</span>
          </h1>
          <p className="mt-6 max-w-[580px] text-[15.5px] leading-relaxed text-[#5c421f] sm:text-[17px]">
            Gradey turns assignments, self-paced study journeys, and daily focus wins into a clear path forward—so you always know what to do next.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => (account && data ? go(data.profile.classId ? data.settings.startupPage : 'class') : toAuth('signup'))}
              className="h-13 cursor-pointer rounded-2xl bg-[#29263c] px-8 text-[15px] font-semibold text-white shadow-[0_14px_28px_rgba(41,38,60,0.3)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:bg-[#1e1b2d] hover:shadow-[0_18px_36px_rgba(41,38,60,0.38)] active:translate-y-0 active:scale-[0.98]"
            >
              Start Leveling UP!
            </button>
            {!account && (
              <button
                type="button"
                onClick={() => toAuth('signin')}
                className="h-13 cursor-pointer rounded-2xl border border-[#29263c]/25 bg-[#fff6df]/85 px-6 text-[14.5px] font-semibold text-[#29263c] backdrop-blur-xs transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-[#fffaf0] hover:shadow-[0_10px_22px_rgba(94,66,42,0.16)] active:scale-[0.98]"
              >
                I already have an account
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
