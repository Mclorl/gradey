import { useState, type FormEvent } from 'react'
import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import LanguageSwitch from '../components/LanguageSwitch'
import { useApp } from '../lib/AppContext'
import { tr } from '../lib/i18n'
import { SUPPORT_EMAIL } from './Help'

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
    <div className="row g-0 min-vh-100 bg-body">
      {/* Left: Golden learning journey showcase */}
      <aside className="col-lg-5 position-relative d-none d-lg-flex flex-column justify-content-between overflow-hidden p-5">
        <div className="amber-backdrop">
          <Stage w={960} h={960} anchor="top-left">
            <AmberLayers offsetX={-180} />
          </Stage>
        </div>

        <button
          type="button"
          onClick={() => go('landing')}
          className="btn border-0 p-0 position-relative align-self-start"
          aria-label={tr('Back to landing')}
        >
          <Wordmark />
        </button>

        <div className="auth-pitch position-relative my-auto py-4">
          <h2>
            {tr('Ready to')} <span className="text-light">{tr('Track, Earn, and Ace it?')}</span>
          </h2>
          <p className="mt-3 fs-6">
            {tr('Begin your academic adventure with Gradey—track grades, level up your study habits, and conquer every semester.')}
          </p>

          <div className="d-flex flex-wrap align-items-end gap-3 mt-5">
            <div className="anim-float-slow">
              <div style={{ transform: 'rotate(-3deg)' }}>
                <ProgressGlance compact />
              </div>
            </div>
            <div className="anim-float-alt mb-3">
              <div style={{ transform: 'rotate(3deg)' }}>
                <XpChip />
              </div>
            </div>
          </div>
        </div>

        <p className="position-relative small fw-semibold">Gradey® 2026</p>
      </aside>

      {/* Right: Clean auth form */}
      <div className="col-lg-7 d-flex flex-column px-3 px-sm-5 py-4">
        <div className="d-flex align-items-center justify-content-between justify-content-lg-end gap-3">
          <button type="button" onClick={() => go('landing')} aria-label={tr('Gradey home')} className="btn border-0 p-0 d-lg-none">
            <Wordmark />
          </button>
          <p className="text-end text-body-secondary">
            {signup ? tr('Already have an account?') : tr('New to Gradey?')}{' '}
            <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="btn btn-link p-0 align-baseline">
              {signup ? tr('Log in') : tr('Create an account')}
            </button>
          </p>
        </div>

        <form onSubmit={submit} key={mode} className="auth-form m-auto py-4 anim-page-in">
          <div className="d-flex align-items-start justify-content-between gap-3">
            <div>
              <p className="eyebrow">{tr('Hola! Hello! Kamusta!')}</p>
              <h1 className="auth-title mt-2">
                <span className="d-block">{signup ? tr('Join') : tr('Welcome to')}</span>
                <span className="d-block">{tr('Gradey!')}</span>
              </h1>
              <p className="mt-2 text-body-secondary">
                {signup ? tr('Start at Level 0 and choose your class.') : tr('Ready when you are, friend.')}
              </p>
            </div>
            <img alt="" aria-hidden height={112} className="pixelated d-none d-sm-block" src="/images/loading/gradey-bounce.gif" />
          </div>

          <div className="vstack gap-3 mt-4">
            {signup && (
              <div>
                <label htmlFor="auth-username" className="form-label">
                  {tr('Username')}
                </label>
                <input
                  id="auth-username"
                  required
                  autoComplete="username"
                  placeholder={tr('e.g. GradeyHero_26')}
                  value={form.username}
                  maxLength={20}
                  onChange={set('username')}
                  className="form-control form-control-lg"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="form-label">
                {signup ? tr('Email address') : tr('Email or username')}
              </label>
              <input
                id="auth-email"
                required
                type={signup ? 'email' : 'text'}
                autoComplete={signup ? 'email' : 'username'}
                placeholder={signup ? tr('you@example.com') : tr('you@example.com or username')}
                value={form.email}
                onChange={set('email')}
                className="form-control form-control-lg"
              />
            </div>
            <div>
              <div className="d-flex align-items-baseline justify-content-between">
                <label htmlFor="auth-password" className="form-label">
                  {tr('Password')}
                </label>
                {!signup && (
                  <button type="button" onClick={() => setNotice((n) => !n)} className="btn btn-link btn-sm p-0">
                    {tr('Forgot password?')}
                  </button>
                )}
              </div>
              <div className="input-group">
                <input
                  id="auth-password"
                  required
                  type={showPw ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? tr('At least 6 characters') : tr('Enter your password')}
                  value={form.password}
                  onChange={set('password')}
                  className="form-control form-control-lg"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="btn btn-light">
                  {showPw ? tr('Hide') : tr('Show')}
                </button>
              </div>
              {notice && (
                <p className="alert alert-warning mt-2">
                  {tr('Need help resetting your password? Email')}{' '}
                  <a className="alert-link" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Gradey] Password reset')}`}>
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  {tr('from your account email.')}
                </p>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="alert alert-danger mt-3 fw-medium">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn btn-dark btn-lg w-100 mt-4">
            {busy ? tr('Please wait…') : signup ? tr('Create account') : tr('Log in')}
          </button>

          <div className="d-flex align-items-center gap-3 my-3">
            <hr className="flex-grow-1 m-0" />
            <span className="small text-body-tertiary">{tr('or')}</span>
            <hr className="flex-grow-1 m-0" />
          </div>

          <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="btn btn-light btn-lg w-100">
            {signup ? tr('Log in to an existing account') : tr('Create a new student account')}
          </button>

          <p className="mt-4 text-center small text-body-tertiary">
            {tr('By continuing, you agree to our Terms of Service and Privacy Policy.')}
          </p>
        </form>

        <div className="auth-form mx-auto d-flex align-items-center justify-content-between gap-3">
          <button type="button" onClick={() => go('landing')} className="btn btn-link btn-sm p-0">
            {tr('← Back to home')}
          </button>
          <LanguageSwitch />
        </div>
      </div>
    </div>
  )
}
