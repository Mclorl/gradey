import { useState, type FormEvent } from 'react'
import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import { useApp } from '../lib/AppContext'
import { SUPPORT_EMAIL } from './Help'

const field =
  'h-12 w-full rounded-xl border border-[#d8c7a7] bg-white px-4 text-[14.5px] text-[#2c293e] outline-none transition-shadow placeholder:text-[#988c7b] focus:border-[#d18f2b] focus:ring-3 focus:ring-[#ffb545]/30'

export default function Auth() {
  const { signIn, signUp, go } = useApp()
  const [mode, setMode] = useState<'signin' | 'signup'>(
    () => (sessionStorage.getItem('gradey:authMode') as 'signin' | 'signup') || 'signin',
  )
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(false)
  const [busy, setBusy] = useState(false)

  const signup = mode === 'signup'
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [k]: e.target.value }))

  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m)
    setError('')
    setNotice(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const err = signup
      ? await signUp(form.username, form.email, form.password)
      : await signIn(form.email, form.password)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="grid min-h-dvh bg-[#fffbf2] lg:grid-cols-[46%_1fr]">
      {/* Left: Golden learning journey showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden p-10 xl:p-14 lg:flex">
        <div className="absolute inset-0 overflow-hidden">
          <Stage w={960} h={960} anchor="top-left">
            <AmberLayers offsetX={-180} />
          </Stage>
        </div>

        <button
          type="button"
          onClick={() => go('landing')}
          className="relative z-10 w-fit cursor-pointer transition-transform hover:scale-[1.02]"
          aria-label="Back to landing"
        >
          <Wordmark />
        </button>

        <div className="relative z-10 my-auto max-w-[500px] py-8">
          <h2 className="text-[44px] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#2c293e] xl:text-[52px]">
            Ready to <span className="text-[#fffaf0]">Track, Earn, and Ace it?</span>
          </h2>
          <p className="mt-4 max-w-[430px] text-[16px] leading-relaxed text-[#5e4727]">
            Begin your academic adventure with Gradey—track grades, level up your study habits, and conquer every semester.
          </p>

          <div className="relative mt-10 flex items-end gap-5">
            <div className="anim-float-slow">
              <div className="-rotate-3">
                <ProgressGlance compact />
              </div>
            </div>
            <div className="anim-float-alt mb-4">
              <div className="rotate-3">
                <XpChip />
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-[12px] font-semibold text-[#5e4727]/75">Gradey® 2026</p>
      </aside>

      {/* Right: Clean auth form */}
      <div className="relative flex min-h-dvh flex-col px-5 sm:px-10">
        <div className="flex items-center justify-between gap-3 pt-6 lg:justify-end lg:pr-6 lg:pt-8">
          <button type="button" onClick={() => go('landing')} aria-label="Gradey home" className="cursor-pointer lg:hidden">
            <Wordmark className="h-9" />
          </button>
          <p className="text-[13.5px] text-[#77664f]">
            {signup ? 'Already have an account?' : 'New to Gradey?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(signup ? 'signin' : 'signup')}
              className="ml-1 cursor-pointer font-semibold text-[#2c293e] underline underline-offset-3 hover:text-[#f77d31]"
            >
              {signup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>

        <form onSubmit={submit} key={mode} className="anim-page-in mx-auto flex w-full max-w-[430px] flex-1 flex-col justify-center py-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8b6532]">Hola! Hello! Kamusta!</p>
              <h1 className="mt-3 text-[34px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">
                <span className="block text-[#f59e0b]">{signup ? 'Join' : 'Welcome to'}</span>
                <span className="block text-[#f77d31]">Gradey!</span>
              </h1>
              <p className="mt-2.5 text-[15px] text-[#77664f]">
                {signup ? 'Start at Level 0 and choose your class.' : 'Ready when you are, friend.'}
              </p>
            </div>
            <img
              alt=""
              aria-hidden
              className="pixelated hidden h-28 w-auto shrink-0 object-contain sm:block"
              src="/images/loading/gradey-bounce.gif"
            />
          </div>

          <div className="mt-7 flex flex-col gap-4">
            {signup && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[13.5px] font-semibold text-[#2c293e]">Username</span>
                <input
                  required
                  autoComplete="username"
                  placeholder="e.g. GradeyHero_26"
                  value={form.username}
                  onChange={set('username')}
                  className={field}
                />
              </label>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="text-[13.5px] font-semibold text-[#2c293e]">
                {signup ? 'Email address' : 'Email or username'}
              </span>
              <input
                required
                type={signup ? 'email' : 'text'}
                autoComplete={signup ? 'email' : 'username'}
                placeholder={signup ? 'you@example.com' : 'you@example.com or username'}
                value={form.email}
                onChange={set('email')}
                className={field}
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[13.5px] font-semibold text-[#2c293e]">Password</span>
                {!signup && (
                  <button
                    type="button"
                    onClick={() => setNotice((n) => !n)}
                    className="cursor-pointer text-[12.5px] font-medium text-[#7c603a] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  required
                  type={showPw ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={set('password')}
                  className={`${field} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md px-2 py-1 text-[12px] font-semibold text-[#77664f] hover:text-[#2c293e]"
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              {notice && (
                <p className="mt-1 rounded-xl border border-[#e7cf9a] bg-[#fff5d8] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#6c5637]">
                  Need help resetting your password? Email{' '}
                  <a className="font-semibold underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Gradey] Password reset')}`}>
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  from your account email.
                </p>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-[#e5aba0] bg-[#fbe9e5] px-3.5 py-2.5 text-[13px] font-medium text-[#8a261a]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 h-12 w-full cursor-pointer rounded-xl bg-[#2c293e] text-[14.5px] font-semibold text-white shadow-[0_8px_20px_rgba(44,41,62,0.2)] transition-all hover:-translate-y-0.5 hover:bg-[#383450] active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#e5dbc8]" />
            <span className="text-[12.5px] text-[#8a7960]">or</span>
            <span className="h-px flex-1 bg-[#e5dbc8]" />
          </div>

          <button
            type="button"
            onClick={() => switchMode(signup ? 'signin' : 'signup')}
            className="h-12 w-full cursor-pointer rounded-xl border border-[#d8c7a7] bg-white text-[14px] font-semibold text-[#2c293e] transition-colors hover:bg-[#fff6df]"
          >
            {signup ? 'Log in to an existing account' : 'Create a new student account'}
          </button>

          <p className="mt-6 text-center text-[12px] leading-relaxed text-[#8a7960]">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </form>

        <div className="mx-auto w-full max-w-[430px] pb-8">
          <button
            type="button"
            onClick={() => go('landing')}
            className="cursor-pointer text-[13px] font-medium text-[#77664f] hover:text-[#2c293e]"
          >
            ← <span className="underline underline-offset-2">Back to home</span>
          </button>
        </div>
      </div>
    </div>
  )
}
