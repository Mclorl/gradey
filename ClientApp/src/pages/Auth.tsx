import { useState, type FormEvent } from 'react'
import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import { useApp } from '../lib/AppContext'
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
          aria-label="Back to landing"
        >
          <Wordmark />
        </button>

        <div className="auth-pitch position-relative my-auto py-4">
          <h2>
            Ready to <span className="text-light">Track, Earn, and Ace it?</span>
          </h2>
          <p className="mt-3 fs-6">
            Begin your academic adventure with Gradey—track grades, level up your study habits, and conquer every semester.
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
          <button type="button" onClick={() => go('landing')} aria-label="Gradey home" className="btn border-0 p-0 d-lg-none">
            <Wordmark />
          </button>
          <p className="text-end text-body-secondary">
            {signup ? 'Already have an account?' : 'New to Gradey?'}{' '}
            <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="btn btn-link p-0 align-baseline">
              {signup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>

        <form onSubmit={submit} key={mode} className="auth-form m-auto py-4 anim-page-in">
          <div className="d-flex align-items-start justify-content-between gap-3">
            <div>
              <p className="eyebrow">Hola! Hello! Kamusta!</p>
              <h1 className="auth-title mt-2">
                <span className="d-block">{signup ? 'Join' : 'Welcome to'}</span>
                <span className="d-block">Gradey!</span>
              </h1>
              <p className="mt-2 text-body-secondary">
                {signup ? 'Start at Level 0 and choose your class.' : 'Ready when you are, friend.'}
              </p>
            </div>
            <img alt="" aria-hidden height={112} className="pixelated d-none d-sm-block" src="/images/loading/gradey-bounce.gif" />
          </div>

          <div className="vstack gap-3 mt-4">
            {signup && (
              <div>
                <label htmlFor="auth-username" className="form-label">
                  Username
                </label>
                <input
                  id="auth-username"
                  required
                  autoComplete="username"
                  placeholder="e.g. GradeyHero_26"
                  value={form.username}
                  onChange={set('username')}
                  className="form-control form-control-lg"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="form-label">
                {signup ? 'Email address' : 'Email or username'}
              </label>
              <input
                id="auth-email"
                required
                type={signup ? 'email' : 'text'}
                autoComplete={signup ? 'email' : 'username'}
                placeholder={signup ? 'you@example.com' : 'you@example.com or username'}
                value={form.email}
                onChange={set('email')}
                className="form-control form-control-lg"
              />
            </div>
            <div>
              <div className="d-flex align-items-baseline justify-content-between">
                <label htmlFor="auth-password" className="form-label">
                  Password
                </label>
                {!signup && (
                  <button type="button" onClick={() => setNotice((n) => !n)} className="btn btn-link btn-sm p-0">
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="input-group">
                <input
                  id="auth-password"
                  required
                  type={showPw ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  placeholder={signup ? 'At least 6 characters' : 'Enter your password'}
                  value={form.password}
                  onChange={set('password')}
                  className="form-control form-control-lg"
                />
                <button type="button" onClick={() => setShowPw((v) => !v)} className="btn btn-light">
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              {notice && (
                <p className="alert alert-warning mt-2">
                  Need help resetting your password? Email{' '}
                  <a className="alert-link" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Gradey] Password reset')}`}>
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  from your account email.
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
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>

          <div className="d-flex align-items-center gap-3 my-3">
            <hr className="flex-grow-1 m-0" />
            <span className="small text-body-tertiary">or</span>
            <hr className="flex-grow-1 m-0" />
          </div>

          <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="btn btn-light btn-lg w-100">
            {signup ? 'Log in to an existing account' : 'Create a new student account'}
          </button>

          <p className="mt-4 text-center small text-body-tertiary">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </form>

        <div className="auth-form mx-auto">
          <button type="button" onClick={() => go('landing')} className="btn btn-link btn-sm p-0">
            ← Back to home
          </button>
        </div>
      </div>
    </div>
  )
}
