import React, { useEffect, useRef, useState } from 'react';

export default function SettingsNavbar({
  profile,
  characterClass,
  isAuthenticated,
  urls,
  onSelectAccountTab,
  onNotify,
  onUiClick,
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const moreRef = useRef(null);
  const avatarRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(e.target)) {
        setAvatarOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch(urls.logoutApi || '/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.href = urls.home || '/';
    }
  }

  function handleDeferredNav(label) {
    onUiClick?.();
    setMoreOpen(false);
    onNotify(`${label} isn't implemented yet — currently focusing on Settings.`, 'info');
  }

  return (
    <header className="relative z-40 h-[84px] sm:h-[96px] w-full bg-[#FFF3D1] px-5 sm:px-10 lg:px-14 flex items-center justify-between border-b border-[#E5CFA2]">
      {/* Brand Wordmark */}
      <a
        href={urls.dashboard || '/Dashboard'}
        onClick={() => onUiClick?.()}
        className="flex items-center shrink-0 opacity-90 hover:opacity-100 transition-opacity"
      >
        <img
          src="/images/brand/gradey-wordmark.png"
          alt="Gradey"
          className="h-10 sm:h-[50px] w-auto object-contain"
        />
      </a>

      {/* Right Navigation Controls matching Figma #374:476 */}
      <nav className="flex items-center gap-2 sm:gap-3" aria-label="Main navigation">
        <a
          href={urls.dashboard || '/Dashboard'}
          onClick={() => onUiClick?.()}
          className="hidden md:inline-flex flex-col items-center justify-center h-[40px] px-4 rounded-[8px] text-[15px] font-semibold text-[#2C293E] hover:bg-[#FFE4A0]/60 transition-colors"
        >
          <span>Home</span>
        </a>

        <a
          href={urls.dashboard || '/Dashboard'}
          onClick={() => onUiClick?.()}
          className="hidden md:inline-flex items-center justify-center h-[40px] px-4 rounded-[8px] bg-[#2C293E] text-[15px] font-medium text-white hover:bg-[#3E3A57] transition-colors"
        >
          Gradey Journey
        </a>

        <button
          type="button"
          onClick={() => {
            onUiClick?.();
            onSelectAccountTab?.();
          }}
          className="hidden sm:inline-flex items-center justify-center h-[40px] px-4 rounded-[8px] bg-[#FFE4A0] text-[15px] font-medium text-[#2C293E] hover:bg-[#2C293E] hover:text-white transition-colors cursor-pointer"
        >
          Profile
        </button>

        <button
          type="button"
          onClick={() => handleDeferredNav('Grades')}
          className="hidden sm:inline-flex items-center justify-center h-[40px] px-4 rounded-[8px] bg-[#FFE4A0] text-[15px] font-medium text-[#2C293E] hover:bg-[#2C293E] hover:text-white transition-colors cursor-pointer"
        >
          Grades
        </button>

        {/* More Options (...) button with active state & dropdown */}
        <div className="relative" ref={moreRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-label="More options"
            onClick={() => {
              onUiClick?.();
              setMoreOpen((o) => !o);
              setAvatarOpen(false);
            }}
            className={`relative inline-flex items-center justify-center h-[40px] px-3.5 rounded-[8px] transition-colors cursor-pointer ${
              moreOpen
                ? 'bg-[#2C293E] text-white'
                : 'bg-[#FFE4A0] text-[#2C293E] hover:bg-[#2C293E] hover:text-white'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
            <span className="absolute -bottom-1 left-1/2 h-[2.5px] w-7 -translate-x-1/2 rounded-full bg-[#F77D31]" />
          </button>

          {moreOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-[230px] rounded-[12px] border border-[#756046] bg-[#FFF9ED] p-1.5 shadow-[0_14px_32px_rgba(44,41,62,0.2)] animate-enter"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUiClick?.();
                  setMoreOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-[8px] bg-[#FFE9C0] px-3 py-2 text-left text-[14px] font-semibold text-[#2C293E] cursor-pointer"
              >
                <span>Settings</span>
                <span className="h-2 w-2 rounded-full bg-[#F77D31]" />
              </button>

              <div className="my-1 border-t border-[#E5D3B3]" />

              {['Manage Subjects', 'Customize Character', 'Friends'].map((item) => (
                <button
                  key={item}
                  type="button"
                  role="menuitem"
                  onClick={() => handleDeferredNav(item)}
                  className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13.5px] text-[#756046] hover:bg-[#FFF3D1] transition-colors cursor-pointer"
                >
                  <span>{item}</span>
                  <span className="rounded-full bg-[#F6EDDA] px-2 py-0.5 text-[10.5px] font-medium text-[#9C855F]">
                    Soon
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Avatar + Chevron dropdown */}
        <div className="relative pl-1" ref={avatarRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={avatarOpen}
            onClick={() => {
              onUiClick?.();
              setAvatarOpen((o) => !o);
              setMoreOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-full p-0.5 hover:bg-[#FFE4A0]/70 transition-colors cursor-pointer"
          >
            <span className="flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[#2B293E] ring-2 ring-[#E2861E]/60 overflow-hidden">
              {characterClass?.iconPath ? (
                <img
                  src={characterClass.iconPath}
                  alt={characterClass.name}
                  className="pixelated h-7 w-7 object-contain"
                />
              ) : (
                <span className="text-sm font-bold text-[#FFE9C0]">
                  {(profile.displayName || 'A').slice(0, 1).toUpperCase()}
                </span>
              )}
            </span>
            <svg
              viewBox="0 0 20 20"
              className={`h-4 w-4 text-[#756046] transition-transform ${
                avatarOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5.5 7.5L10 12l4.5-4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {avatarOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-[230px] rounded-[12px] border border-[#756046] bg-[#FFF9ED] p-2 shadow-[0_14px_32px_rgba(44,41,62,0.2)] animate-enter"
            >
              <div className="border-b border-[#E5D3B3] px-2.5 pb-2.5 mb-1.5">
                <div className="text-[14px] font-bold text-[#2C293E] truncate">
                  {profile.displayName}
                </div>
                <div className="text-[12px] text-[#9C855F] truncate">
                  @{profile.usernameHandle} • Lv. {profile.level}
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onUiClick?.();
                  setAvatarOpen(false);
                  onSelectAccountTab?.();
                }}
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[13.5px] font-medium text-[#2C293E] hover:bg-[#FFE9C0] cursor-pointer"
              >
                My Account
              </button>

              <a
                href={urls.dashboard || '/Dashboard'}
                role="menuitem"
                className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[13.5px] font-medium text-[#2C293E] hover:bg-[#FFE9C0]"
              >
                Back to Dashboard
              </a>

              <div className="my-1 border-t border-[#E5D3B3]" />

              {isAuthenticated ? (
                <button
                  type="button"
                  role="menuitem"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[13.5px] font-semibold text-[#B42318] hover:bg-[#FEECEB] cursor-pointer"
                >
                  {loggingOut ? 'Signing out…' : 'Sign out'}
                </button>
              ) : (
                <a
                  href={urls.login || '/Auth/Login'}
                  role="menuitem"
                  className="flex w-full items-center rounded-[8px] px-2.5 py-2 text-left text-[13.5px] font-semibold text-[#2C293E] hover:bg-[#FFE9C0]"
                >
                  Sign in
                </a>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
