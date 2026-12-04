import React, { useState } from 'react';
import AmbientBackdrop from '../components/AmbientBackdrop';

const FALLBACK_CLASSES = [
  {
    slug: 'fighter',
    name: 'Fighter',
    tagline: 'Cuts through tough deadlines with steady discipline.',
    iconPath: '/images/classes/fighter.png',
    accentColor: '#E11D48',
  },
  {
    slug: 'mage',
    name: 'Mage',
    tagline: 'Masters complex concepts and unlocks bonus XP.',
    iconPath: '/images/classes/mage.png',
    accentColor: '#9333EA',
  },
  {
    slug: 'necromancer',
    name: 'Necromancer',
    tagline: 'Revives overdue tasks into unstoppable streaks.',
    iconPath: '/images/classes/necromancer.png',
    accentColor: '#14B8A6',
  },
  {
    slug: 'archer',
    name: 'Archer',
    tagline: 'Hits every exam target with sharp precision.',
    iconPath: '/images/classes/archer.png',
    accentColor: '#84CC16',
  },
  {
    slug: 'rogue',
    name: 'Rogue',
    tagline: 'Clears daily study quests with lightning speed.',
    iconPath: '/images/classes/rogue.png',
    accentColor: '#06B6D4',
  },
  {
    slug: 'paladin',
    name: 'Paladin',
    tagline: 'Guards study streaks and uplifts the whole party.',
    iconPath: '/images/classes/paladin.png',
    accentColor: '#F59E0B',
  },
];

export default function ClassSelectionPage({
  classes = FALLBACK_CLASSES,
  initialNickname = '',
  initialClassSlug = '',
  urls = {},
}) {
  const roleClasses = classes && classes.length > 0 ? classes : FALLBACK_CLASSES;
  const [nickname, setNickname] = useState(initialNickname || '');
  const [selectedSlug, setSelectedSlug] = useState(initialClassSlug || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedClass = roleClasses.find((c) => c.slug === selectedSlug) || null;

  async function handleStart(e) {
    e.preventDefault();
    setError('');

    if (nickname.trim().length < 2) {
      setError('Please enter a nickname (at least 2 characters).');
      return;
    }

    if (!selectedSlug) {
      setError('Please pick your RPG class before starting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(urls.saveApi || '/api/class-selection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname.trim(),
          classSlug: selectedSlug,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || 'Could not save your class selection.');
        setSubmitting(false);
        return;
      }

      window.location.href = data.redirectUrl || '/Loading?to=/Dashboard';
    } catch {
      setError('Unable to reach server. Please try again.');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full flex flex-col overflow-x-hidden bg-[#FFF2D1]">
      {/* Top Cream Header with Centered Gradey Wordmark */}
      <header className="relative z-30 h-[84px] sm:h-[96px] w-full bg-[#FFF2D1] flex items-center justify-center px-6 border-b border-[#F2DFB4]/60">
        <a
          href={urls.home || '/'}
          className="inline-flex items-center transition-transform duration-200 hover:scale-[1.03]"
          aria-label="Gradey Home"
        >
          <img
            src="/images/brand/gradey-wordmark.png"
            alt="Gradey"
            className="h-11 sm:h-[52px] w-auto object-contain opacity-95"
          />
        </a>
      </header>

      {/* Main Golden Stage */}
      <main className="relative flex-1 min-h-[calc(100vh-96px)] flex flex-col items-center justify-between px-5 sm:px-8 py-10 sm:py-14 overflow-hidden">
        <AmbientBackdrop />

        <form
          onSubmit={handleStart}
          className="relative z-20 my-auto flex w-full max-w-[1168px] flex-col items-center"
          noValidate
        >
          {/* Nickname White Pill Container (exact double-framed Figma look) */}
          <div className="animate-enter w-full max-w-[852px] rounded-[18px] bg-white p-3.5 sm:p-4 shadow-[0_8px_22px_rgba(148,96,24,0.14)] ring-1 ring-[#D6CFC5]">
            <label htmlFor="nickname-input" className="sr-only">
              Enter nickname
            </label>
            <input
              id="nickname-input"
              type="text"
              maxLength={60}
              value={nickname}
              onChange={(e) => {
                setNickname(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter nickname"
              className="h-[60px] sm:h-[66px] w-full rounded-[14px] border-2 border-[#D6CFC5] bg-white px-6 text-xl sm:text-[26px] font-semibold text-[#272537] placeholder:text-[#78716C] shadow-[0_4px_4px_rgba(0,0,0,0.2)] transition-all duration-200 focus:border-[#F26514] focus:outline-none focus:ring-4 focus:ring-[#F26514]/20"
            />
          </div>

          {/* 3x2 Grid of RPG Class Cards */}
          <div className="animate-enter-delay-1 mt-12 sm:mt-16 grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {roleClasses.map((role, index) => {
              const isSelected = selectedSlug === role.slug;
              return (
                <button
                  key={role.slug}
                  type="button"
                  onClick={() => {
                    setSelectedSlug(role.slug);
                    if (error) setError('');
                  }}
                  aria-pressed={isSelected}
                  style={{ animationDelay: `${index * 55}ms` }}
                  className={`group cursor-pointer relative h-[126px] sm:h-[132px] w-full rounded-[28px] overflow-hidden text-left transition-all duration-200 ${
                    isSelected
                      ? 'bg-[#4C425E] -translate-y-1.5 ring-4 ring-[#FFF5CC] shadow-[0_18px_36px_rgba(43,41,62,0.38)]'
                      : 'bg-[#433A51] hover:-translate-y-1 hover:bg-[#4B415C] hover:shadow-[0_14px_28px_rgba(43,41,62,0.28)] shadow-[0_6px_16px_rgba(43,41,62,0.18)]'
                  }`}
                >
                  {/* Left Dark Circular Emblem Medallion */}
                  <div className="pointer-events-none absolute -left-3 top-1/2 -translate-y-1/2 h-[132px] w-[132px] rounded-full bg-[#2B293E] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    <img
                      src={role.iconPath}
                      alt={role.name}
                      className={`pixelated h-[92px] w-[92px] sm:h-[100px] sm:w-[100px] object-contain transition-transform duration-300 ${
                        isSelected
                          ? 'animate-icon-pop scale-110'
                          : 'group-hover:scale-110 group-hover:-rotate-3'
                      }`}
                    />
                  </div>

                  {/* Role Label */}
                  <div className="relative z-10 flex h-full items-center pl-[142px] pr-6">
                    <span className="text-[24px] sm:text-[28px] font-semibold tracking-tight text-[#FFEDD5] transition-colors group-hover:text-white">
                      {role.name}
                    </span>
                  </div>

                  {/* Subtle Selected Badge */}
                  {isSelected && (
                    <span
                      className="absolute right-4 top-3.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FEB345] text-xs font-extrabold text-[#272537] shadow"
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Subtle Selected Class Tagline / Error Area */}
          <div className="mt-6 min-h-[28px] text-center">
            {error ? (
              <p
                role="alert"
                className="inline-block rounded-full bg-[#2B293E]/90 px-4 py-1 text-sm font-medium text-[#FFE4B5] shadow"
              >
                {error}
              </p>
            ) : selectedClass ? (
              <p className="text-sm font-semibold text-[#544024]">
                <span className="text-[#272537]">{selectedClass.name}:</span>{' '}
                {selectedClass.tagline}
              </p>
            ) : (
              <p className="text-sm font-medium text-[#6C5636]/80">
                Choose a hero class to personalize your Gradey quest
              </p>
            )}
          </div>

          {/* Pixel-Style Tactile Orange Start Button */}
          <div className="animate-enter-delay-2 mt-7 sm:mt-9">
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer relative inline-flex h-[58px] w-[258px] items-center justify-center rounded-[7px] border-4 border-[#3E1E08] bg-[#F26514] text-[28px] font-bold tracking-tight text-[#FFE0B5] shadow-[6px_6px_0px_rgba(44,41,62,0.28),0_10px_18px_rgba(0,0,0,0.2)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#FA7021] active:translate-y-1 active:shadow-[2px_2px_0px_rgba(44,41,62,0.34)] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {submitting ? 'Starting…' : 'Start'}
            </button>
          </div>
        </form>

        {/* Bottom Copyright */}
        <footer className="relative z-20 mt-10 text-center">
          <p className="text-sm font-bold text-[#6E5B43]/70 underline underline-offset-2">
            Gradey® 2026
          </p>
        </footer>
      </main>
    </div>
  );
}
