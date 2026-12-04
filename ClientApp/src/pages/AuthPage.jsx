import React, { useState } from 'react';
import AmbientBackdrop from '../components/AmbientBackdrop';
import GradeCard from '../components/GradeCard';
import XpPill from '../components/XpPill';

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.44a5.51 5.51 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.26A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.26v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.36l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.25 6.64l4 3.1C6.2 6.89 8.86 4.77 12 4.77z"
      />
    </svg>
  );
}

export default function AuthPage({
  initialMode = 'login',
  urls = {},
}) {
  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [infoNotice, setInfoNotice] = useState('');

  const isRegister = mode === 'register';

  function toggleMode() {
    const nextMode = isRegister ? 'login' : 'register';
    setMode(nextMode);
    setError('');
    setInfoNotice('');
    setDbUnavailable(false);
    try {
      const nextPath = nextMode === 'register' ? '/Auth/Register' : '/Auth/Login';
      window.history.replaceState(null, '', nextPath);
    } catch {
      // Ignore history API issues
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoNotice('');
    setDbUnavailable(false);

    if (!email.trim() || !password) {
      setError('Please enter your email address and password.');
      return;
    }

    if (isRegister && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (isRegister && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isRegister
        ? urls.registerApi || '/api/auth/register'
        : urls.loginApi || '/api/auth/login';

      const payload = isRegister
        ? { email: email.trim(), password, confirmPassword }
        : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        setError(data.message || 'Authentication failed. Please try again.');
        if (data.dbUnavailable) {
          setDbUnavailable(true);
        }
        setSubmitting(false);
        return;
      }

      window.location.href = data.redirectUrl || urls.classSelection || '/ClassSelection';
    } catch {
      setError('Network error while contacting the ASP.NET Core backend.');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-[47.2%_52.8%] bg-[#FEF9F2] overflow-x-hidden">
      {/* Left Golden Showcase Column */}
      <aside className="relative flex flex-col justify-between overflow-hidden px-8 py-8 sm:px-12 lg:px-14 lg:py-10 min-h-[420px] lg:min-h-screen">
        <AmbientBackdrop />

        {/* Brand Wordmark */}
        <div className="relative z-20">
          <a
            href={urls.home || '/'}
            className="inline-flex items-center transition-transform duration-200 hover:scale-[1.03]"
            aria-label="Back to Gradey Home"
          >
            <img
              src="/images/brand/gradey-wordmark.png"
              alt="Gradey"
              className="h-10 sm:h-11 w-auto object-contain"
            />
          </a>
        </div>

        {/* Motivational Headline */}
        <div className="relative z-20 mt-10 lg:mt-6">
          <h1 className="animate-enter text-[38px] sm:text-[48px] xl:text-[56px] font-extrabold leading-[1.09] tracking-[-0.03em] text-[#272537]">
            Ready to{' '}
            <span className="text-white drop-shadow-[0_2px_10px_rgba(180,108,16,0.2)]">
              Track,
            </span>
            <br />
            <span className="text-white drop-shadow-[0_2px_10px_rgba(180,108,16,0.2)]">
              Earn, and Ace it?
            </span>
          </h1>
          <p className="animate-enter-delay-1 mt-4 max-w-[440px] text-[15px] sm:text-[16px] leading-[1.6] text-[#5B482D]">
            Begin your academic journey with Gradey, the study buddy that&apos;s
            with you all the way!
          </p>
        </div>

        {/* Floating Grade Card + Overlapping XP Pill + Lightbulb Milestone */}
        <div className="relative z-20 mt-10 flex items-center justify-center lg:justify-start pb-2">
          <div className="relative ml-2 sm:ml-6">
            {/* Lightbulb Hex floating at top-right */}
            <img
              src="/images/landing/milestone-lightbulb.svg"
              alt=""
              aria-hidden="true"
              className="animate-float-tile-1 pointer-events-none absolute -right-14 -top-14 z-20 w-[96px] sm:w-[112px] h-auto select-none"
            />

            {/* Tilted Overall Grade Card */}
            <div className="animate-float-slow">
              <div className="-rotate-[8deg]">
                <GradeCard
                  grade="89.2"
                  momentum="Strong momentum"
                  delta="+2.4%"
                  compact
                />
              </div>
            </div>

            {/* Overlapping Bottom-Right XP Pill */}
            <div className="animate-float-tile-2 absolute -right-6 bottom-1 z-30">
              <div className="rotate-[7deg]">
                <XpPill xp="720 XP" level="Level 7" />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Warm Off-White Auth Panel */}
      <main className="relative flex flex-col justify-between bg-[#FEF9F2] px-6 py-8 sm:px-12 lg:px-16">
        {/* Top-Right Account Mode Toggle */}
        <div className="flex items-center justify-end gap-2 text-sm text-[#6B5D4D]">
          <span>{isRegister ? 'Already have an account?' : 'New to Gradey?'}</span>
          <button
            type="button"
            onClick={toggleMode}
            className="cursor-pointer font-semibold text-[#272537] underline underline-offset-4 transition-colors hover:text-[#EA5C1B]"
          >
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </div>

        {/* Center Auth Form Card */}
        <div className="mx-auto my-8 w-full max-w-[448px] animate-enter">
          {/* Header + Bouncing Pixel-Art G Block GIF */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#7D6E5D] uppercase">
                HOLA! HELLO! KAMUSTA!
              </p>
              <h2 className="mt-3 text-[36px] sm:text-[42px] font-extrabold leading-[1.08] tracking-[-0.025em] bg-gradient-to-b from-[#FEB13D] to-[#FC7C36] bg-clip-text text-transparent">
                {isRegister ? (
                  <>
                    Join
                    <br />
                    Gradey!
                  </>
                ) : (
                  <>
                    Welcome to
                    <br />
                    Gradey!
                  </>
                )}
              </h2>
              <p className="mt-3 text-[15px] text-[#726455]">
                {isRegister
                  ? 'Create your study profile and pick a class!'
                  : 'Ready when you are, friend!'}
              </p>
            </div>

            <div className="shrink-0 -mt-1">
              <img
                src="/images/loading/gradey-bounce.gif"
                alt="Bouncing Gradey mascot"
                className="pixelated h-[126px] sm:h-[144px] w-auto object-contain select-none"
              />
            </div>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-email"
                className="block text-[13px] font-semibold text-[#272537] mb-1.5"
              >
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-[12px] border border-[#DFD5C8] bg-white px-4 py-3.5 text-[15px] text-[#272537] placeholder:text-[#9A8E80] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all focus:border-[#FC7C36] focus:outline-none focus:ring-4 focus:ring-[#FEB345]/25"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[13px] font-semibold text-[#272537] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-[12px] border border-[#DFD5C8] bg-white px-4 py-3.5 pr-16 text-[15px] text-[#272537] placeholder:text-[#9A8E80] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all focus:border-[#FC7C36] focus:outline-none focus:ring-4 focus:ring-[#FEB345]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="cursor-pointer absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#7A6B5A] hover:text-[#272537]"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {isRegister ? (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[13px] font-semibold text-[#272537] mb-1.5"
                >
                  Confirm password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-[12px] border border-[#DFD5C8] bg-white px-4 py-3.5 text-[15px] text-[#272537] placeholder:text-[#9A8E80] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all focus:border-[#FC7C36] focus:outline-none focus:ring-4 focus:ring-[#FEB345]/25"
                />
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setInfoNotice(
                      'Password reset emails can be wired to SMTP/SendGrid later. Create a new account to test MySQL signup!'
                    )
                  }
                  className="cursor-pointer text-[13px] font-medium text-[#574A3E] hover:text-[#272537] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800"
              >
                <p className="font-medium">{error}</p>
                {dbUnavailable && (
                  <a
                    href={urls.classSelection || '/ClassSelection'}
                    className="mt-2 inline-block font-semibold text-[#2B293E] underline underline-offset-2 hover:text-[#EA5C1B]"
                  >
                    Continue to Class Selection preview →
                  </a>
                )}
              </div>
            )}

            {infoNotice && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                {infoNotice}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer mt-2 w-full rounded-[12px] bg-[#2B293E] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_10px_22px_rgba(43,41,62,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1E1C2E] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? isRegister
                  ? 'Creating account…'
                  : 'Logging in…'
                : isRegister
                ? 'Create account'
                : 'Log in'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-xs font-medium text-[#8C7E6E]">
            <div className="h-px flex-1 bg-[#E7DEC9]" />
            <span>or continue with</span>
            <div className="h-px flex-1 bg-[#E7DEC9]" />
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={() =>
              setInfoNotice(
                'Google OAuth can be enabled via Microsoft.AspNetCore.Authentication.Google in Program.cs.'
              )
            }
            className="cursor-pointer flex w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#DFD5C8] bg-[#FFFDF9] px-5 py-3.5 text-[14px] font-semibold text-[#272537] transition-all duration-150 hover:border-[#CBBDA9] hover:bg-white"
          >
            <GoogleIcon />
            <span>Google</span>
          </button>

          {/* Terms */}
          <p className="mt-5 text-center text-[12px] leading-relaxed text-[#7E7060]">
            By continuing, you agree to our{' '}
            <a
              href="#terms"
              onClick={(e) => {
                e.preventDefault();
                setInfoNotice('Gradey Terms of Service & Privacy Policy placeholder.');
              }}
              className="underline underline-offset-2 hover:text-[#272537]"
            >
              Terms of Service
            </a>{' '}
            and{' '}
            <a
              href="#privacy"
              onClick={(e) => {
                e.preventDefault();
                setInfoNotice('Gradey Terms of Service & Privacy Policy placeholder.');
              }}
              className="underline underline-offset-2 hover:text-[#272537]"
            >
              Privacy Policy
            </a>
            .
          </p>
        </div>

        {/* Bottom Back Link */}
        <div className="mx-auto w-full max-w-[448px]">
          <a
            href={urls.home || '/'}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6C5E4D] transition-colors hover:text-[#272537]"
          >
            <span aria-hidden="true">←</span>
            <span className="underline underline-offset-4">Back to home</span>
          </a>
        </div>
      </main>
    </div>
  );
}
