import React from 'react';
import AmbientBackdrop from '../components/AmbientBackdrop';
import GradeCard from '../components/GradeCard';
import XpPill from '../components/XpPill';

export default function LandingPage({
  isAuthenticated = false,
  nickname = null,
  urls = {},
}) {
  const loginUrl = urls.login || '/Auth/Login';
  const registerUrl = urls.register || '/Auth/Register';
  const ctaUrl = isAuthenticated
    ? urls.classSelection || '/ClassSelection'
    : registerUrl;

  return (
    <div className="min-h-screen w-full flex flex-col overflow-x-hidden bg-[#FFF2D1]">
      {/* Top Cream Navigation Bar with Patrolling Pixel Characters */}
      <header className="relative z-30 h-[84px] sm:h-[92px] w-full bg-[#FFF2D1] px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4 border-b border-[#F2DFB4]/60">
        <a
          href="/"
          className="relative z-20 flex items-center shrink-0 transition-transform duration-200 hover:scale-[1.03]"
          aria-label="Gradey Home"
        >
          <img
            src="/images/brand/gradey-wordmark.png"
            alt="Gradey"
            className="h-10 sm:h-12 w-auto object-contain"
          />
        </a>

        {/* Animated pixel-art walking track (matching landing page.mp4) */}
        <div
          aria-hidden="true"
          className="relative hidden md:block flex-1 h-full overflow-hidden mx-2"
        >
          <img
            src="/images/landing/walker-boy.gif"
            alt=""
            className="pixelated animate-patrol-boy absolute bottom-1.5 h-[62px] w-auto select-none pointer-events-none"
          />
          <img
            src="/images/landing/walker-girl.gif"
            alt=""
            className="pixelated animate-patrol-girl absolute bottom-1.5 h-[66px] w-auto select-none pointer-events-none"
          />
        </div>

        {/* Auth Action Buttons */}
        <nav className="relative z-20 flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              <a
                href={urls.dashboard || '/Dashboard'}
                className="rounded-[14px] border border-[#272537] bg-transparent px-5 py-2.5 text-sm font-semibold text-[#272537] transition-all duration-200 hover:bg-[#272537] hover:text-[#FFF8E7]"
              >
                {nickname ? `Hi, ${nickname}` : 'Dashboard'}
              </a>
              <a
                href={urls.classSelection || '/ClassSelection'}
                className="rounded-[14px] bg-[#FEB345] px-5 py-2.5 text-sm font-semibold text-[#272537] shadow-[0_4px_12px_rgba(254,179,69,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F9A832]"
              >
                Choose Class
              </a>
            </>
          ) : (
            <>
              <a
                href={loginUrl}
                className="rounded-[14px] border border-[#272537] bg-transparent px-6 py-2.5 text-sm font-semibold text-[#272537] transition-all duration-200 hover:bg-[#272537] hover:text-[#FFF8E7]"
              >
                Sign in
              </a>
              <a
                href={registerUrl}
                className="rounded-[14px] bg-[#FEB345] px-6 py-2.5 text-sm font-semibold text-[#272537] shadow-[0_4px_14px_rgba(254,179,69,0.38)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#F9A832]"
              >
                Sign up
              </a>
            </>
          )}
        </nav>
      </header>

      {/* Main Golden Hero Stage */}
      <main className="relative flex-1 min-h-[calc(100vh-92px)] flex items-center justify-center overflow-hidden px-6 py-16">
        <AmbientBackdrop />

        {/* Subtle Curved Dotted Quest Path SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 868"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M 795 162 C 770 232, 628 214, 622 292 C 618 355, 765 398, 822 478 C 878 556, 800 622, 898 666 C 986 704, 1030 712, 1054 762"
            stroke="#8A642E"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="6 11"
            className="animate-dash-flow"
          />
        </svg>

        {/* Left Tilted Overall Grade Card */}
        <div className="pointer-events-none hidden lg:block absolute -left-8 xl:-left-5 top-[10%] z-10">
          <div className="animate-float-slow">
            <div className="-rotate-[12deg]">
              <GradeCard grade="89.2" momentum="Strong momentum" delta="+2.4%" />
            </div>
          </div>
        </div>

        {/* Bottom-Left Tilted 720 XP Pill */}
        <div className="pointer-events-none hidden md:block absolute left-[12%] lg:left-[20%] bottom-[10%] z-10">
          <div className="animate-float-tile-2">
            <div className="-rotate-[10deg]">
              <XpPill xp="720 XP" level="Level 7" />
            </div>
          </div>
        </div>

        {/* Top-Center-Right Medal Milestone Hex Tile */}
        <div className="pointer-events-none hidden md:block absolute left-[55%] top-[2%] z-10">
          <img
            src="/images/landing/milestone-medal.svg"
            alt=""
            className="animate-float-tile-1 w-[124px] lg:w-[144px] h-auto select-none"
          />
        </div>

        {/* Right-Middle Lightbulb Concept Check Milestone Hex Tile */}
        <div className="pointer-events-none hidden md:block absolute right-[2%] lg:right-[3.5%] top-[30%] z-10">
          <img
            src="/images/landing/milestone-lightbulb.svg"
            alt=""
            className="animate-float-tile-2 w-[112px] lg:w-[132px] h-auto select-none"
          />
        </div>

        {/* Bottom-Right Orange Quiz Milestone Hex Tile */}
        <div className="pointer-events-none hidden md:block absolute right-[10%] lg:right-[11.5%] bottom-[2%] z-10">
          <img
            src="/images/landing/milestone-quiz.svg"
            alt=""
            className="animate-float-tile-3 w-[132px] lg:w-[154px] h-auto select-none"
          />
        </div>

        {/* Centered Hero Content */}
        <section className="relative z-20 mx-auto max-w-[780px] text-center flex flex-col items-center">
          <h1 className="animate-enter text-[44px] sm:text-[60px] lg:text-[74px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#272537]">
            Make every grade
            <br />
            feel like{' '}
            <span className="text-white drop-shadow-[0_2px_12px_rgba(180,108,16,0.22)]">
              progress.
            </span>
          </h1>

          <p className="animate-enter-delay-1 mt-6 max-w-[630px] text-[15px] sm:text-[17px] leading-[1.6] font-normal text-[#5A472D]">
            Gradey turns assignments, goals, and small daily wins into a clear path
            forward
            <br className="hidden sm:inline" /> —so you always know what to do next.
          </p>

          <div className="animate-enter-delay-2 mt-9 flex flex-wrap items-center justify-center gap-4">
            <a
              href={ctaUrl}
              className="group inline-flex items-center justify-center gap-2 rounded-[16px] bg-[#28263B] px-8 py-4 text-[15px] font-semibold text-white shadow-[0_14px_28px_rgba(40,38,59,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1D1B2D] hover:shadow-[0_18px_34px_rgba(40,38,59,0.36)] active:translate-y-0"
            >
              <span>Start Leveling UP!</span>
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
