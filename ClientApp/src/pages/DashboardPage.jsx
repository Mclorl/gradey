import React, { useState } from 'react';
import AmbientBackdrop from '../components/AmbientBackdrop';
import GradeCard from '../components/GradeCard';
import XpPill from '../components/XpPill';

export default function DashboardPage({
  dbConnected = false,
  isAuthenticated = false,
  email = null,
  nickname = 'Adventurer',
  xp = 720,
  level = 7,
  overallGrade = 89.2,
  characterClass = null,
  urls = {},
}) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch(urls.logoutApi || '/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = urls.home || '/';
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col overflow-x-hidden bg-[#FFF2D1]">
      {/* Header */}
      <header className="relative z-30 h-[84px] w-full bg-[#FFF2D1] px-6 sm:px-10 flex items-center justify-between border-b border-[#F2DFB4]/60">
        <a href={urls.home || '/'} className="flex items-center">
          <img
            src="/images/brand/gradey-wordmark.png"
            alt="Gradey"
            className="h-10 sm:h-11 w-auto object-contain"
          />
        </a>

        <div className="flex items-center gap-3">
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              dbConnected
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                dbConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {dbConnected ? 'MySQL Connected' : 'MySQL Offline (Preview Mode)'}
          </span>

          <a
            href={urls.settings || '/Settings'}
            className="rounded-[12px] border border-[#E5D7BE] bg-[#FFE4A0] px-4 py-2 text-sm font-semibold text-[#272537] transition-colors hover:bg-[#272537] hover:text-[#FFF2D1]"
          >
            Settings
          </a>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="cursor-pointer rounded-[12px] border border-[#272537] px-4 py-2 text-sm font-semibold text-[#272537] transition-colors hover:bg-[#272537] hover:text-[#FFF2D1]"
            >
              {loggingOut ? 'Signing out…' : 'Sign out'}
            </button>
          ) : (
            <a
              href={urls.login || '/Auth/Login'}
              className="rounded-[12px] bg-[#28263B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D1B2D]"
            >
              Sign in
            </a>
          )}
        </div>
      </header>

      <main className="relative flex-1 flex items-center justify-center px-6 py-12 overflow-hidden">
        <AmbientBackdrop />

        <div className="relative z-20 mx-auto w-full max-w-[980px] rounded-[28px] border border-[#FFF6DA]/80 bg-[#FEF9F2]/95 p-7 sm:p-10 shadow-[0_24px_50px_rgba(148,96,24,0.2)] backdrop-blur-sm animate-enter">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Hero Profile Card */}
            <div className="flex items-center gap-5">
              <div className="h-24 w-24 rounded-full bg-[#2B293E] flex items-center justify-center shadow-lg shrink-0 ring-4 ring-[#FEB345]/50">
                {characterClass?.iconPath && (
                  <img
                    src={characterClass.iconPath}
                    alt={characterClass.name}
                    className="pixelated h-16 w-16 object-contain"
                  />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8A6D43]">
                  Learning Space Ready
                </p>
                <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-[#272537]">
                  Welcome, {nickname}!
                </h1>
                <p className="mt-1 text-sm text-[#6B5D4D]">
                  Class:{' '}
                  <span className="font-bold text-[#272537]">
                    {characterClass?.name || 'Fighter'}
                  </span>
                  {email ? ` • ${email}` : ''}
                </p>
              </div>
            </div>

            <XpPill xp={`${xp} XP`} level={`Level ${level}`} />
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="flex justify-center">
              <GradeCard
                grade={Number(overallGrade).toFixed(1)}
                momentum="Strong momentum"
                delta="+2.4%"
                showOrbit={false}
                compact
              />
            </div>

            {/* Quick Screen Switcher for Demo / Grading */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#6B5D4D]">
                Implemented Screens (Landing → Loading 2)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={urls.home || '/'}
                  className="rounded-xl border border-[#E5D7BE] bg-white px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] hover:bg-[#FFF9ED] transition-colors"
                >
                  1. Landing Page →
                </a>
                <a
                  href={urls.login || '/Auth/Login'}
                  className="rounded-xl border border-[#E5D7BE] bg-white px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] hover:bg-[#FFF9ED] transition-colors"
                >
                  2. Auth (Login) →
                </a>
                <a
                  href={urls.register || '/Auth/Register'}
                  className="rounded-xl border border-[#E5D7BE] bg-white px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] hover:bg-[#FFF9ED] transition-colors"
                >
                  3. Auth (Sign Up) →
                </a>
                <a
                  href={urls.classSelection || '/ClassSelection'}
                  className="rounded-xl border border-[#E5D7BE] bg-white px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] hover:bg-[#FFF9ED] transition-colors"
                >
                  4. Class Selection →
                </a>
                <a
                  href={urls.loadingVar1 || '/Loading/Var1?to=/Dashboard'}
                  className="rounded-xl border border-[#E5D7BE] bg-[#FFF4D8] px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] transition-colors"
                >
                  5. Loading Screen 1 →
                </a>
                <a
                  href={urls.loadingVar2 || '/Loading/Var2?to=/Dashboard'}
                  className="rounded-xl border border-[#E5D7BE] bg-[#FFF4D8] px-4 py-3 text-sm font-semibold text-[#272537] hover:border-[#F26514] transition-colors"
                >
                  6. Loading Screen 2 →
                </a>
                <a
                  href={urls.settings || '/Settings'}
                  className="sm:col-span-2 rounded-xl border border-[#756046] bg-[#FFE9C0] px-4 py-3 text-sm font-bold text-[#2C293E] hover:bg-[#2C293E] hover:text-[#FFF9ED] transition-colors"
                >
                  7. Settings (My Account, General, Academic Preferences, Game Settings) →
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
