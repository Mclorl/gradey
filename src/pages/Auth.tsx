import { useState, type FormEvent } from 'react'
import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import { useApp } from '../lib/AppContext'
import { SUPPORT_EMAIL } from './Help'

const field =
  'font-inter-regular h-[54px] w-full rounded-[10px] border border-[#ddd2bf] bg-white px-[16px] text-[15px] leading-[22.5px] text-[#2c293e] outline-none transition-shadow placeholder:text-[#8c8379] focus:border-[#ffb545] focus:shadow-[0_0_0_3px_#ffb54540]'
const label = 'font-inter-medium block text-[14px] leading-[21px] text-[#2c293e]'

function JourneyPanel() {
  return (
    <>
      <AmberLayers offsetX={-260} />
      <Wordmark className="absolute left-[44px] top-[31.99px]" />
      {/* Headline + intro flow together so a wrapped headline pushes the intro down instead of overlapping it. */}
      <div className="absolute left-[64px] top-[205px] flex w-[555px] flex-col">
        <p className="font-inter-bold text-[60px] leading-[62.4px] tracking-[-2.8px] text-[#2c293e]">
          Ready to <span className="text-white">Track, Earn, and Ace it?</span>
        </p>
        <p className="font-inter-regular ml-[3px] mt-[25px] w-[500px] text-[17px] leading-[28.05px] text-[#64543f]">Begin your academic journey with Gradey, the study buddy that’s with you all the way!</p>
      </div>
      <div className="absolute left-[70px] top-[451.04px] flex h-[459.365px] w-[504.817px] items-center justify-center">
        <div className="flex-none -rotate-5">
          <ProgressGlance />
        </div>
      </div>
      <div className="anim-hex-float absolute inset-[45.94%_9.35%_44.06%_75.59%]">
        <div className="absolute inset-[0_0_-10.83%_0]">
          <img alt="" className="block size-full max-w-none" src="/assets/19087f9804b43492.svg" />
        </div>
      </div>
      <div className="absolute left-[425.94px] top-[748px] flex h-[70.33px] w-[126.4px] items-center justify-center">
        <div className="flex-none rotate-6">
          <XpChip />
        </div>
      </div>
    </>
  )
}

export default function Auth() {
  const { signIn, signUp, go } = useApp()
  const [mode, setMode] = useState<'signin' | 'signup'>(() => (sessionStorage.getItem('gradey:authMode') as 'signin' | 'signup') || 'signin')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value })
  const signup = mode === 'signup'
  const switchMode = (m: 'signin' | 'signup') => {
    setMode(m)
    setError('')
    setNotice(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const err = signup ? await signUp(form.username, form.email, form.password) : await signIn(form.email, form.password)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="grid min-h-dvh bg-[#fffbf2] lg:grid-cols-[47.22%_1fr]">
      {/* Left: "Your learning journey" */}
      <aside className="relative hidden overflow-hidden lg:block">
        <Stage w={680} h={960} anchor="top-left">
          <JourneyPanel />
        </Stage>
      </aside>

      {/* Right: log in / sign up form */}
      <div className="relative flex min-h-dvh flex-col px-5 sm:px-10">
        <div className="flex items-center justify-between gap-3 pt-[28px] lg:justify-end lg:pr-[60px] lg:pt-[40.71px]">
          <button type="button" onClick={() => go('landing')} aria-label="Gradey home" className="cursor-pointer lg:hidden">
            <Wordmark className="origin-left scale-[0.75]" />
          </button>
          <p className="font-inter-regular text-[14px] leading-[21px] text-[#77664f]">
            {signup ? 'Already have an account?' : 'New to Gradey?'}{' '}
            <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="font-inter-semibold ml-[6px] cursor-pointer text-[#2c293e] underline underline-offset-2 hover:text-[#f77d31]">
              {signup ? 'Log in' : 'Create an account'}
            </button>
          </p>
        </div>

        <form onSubmit={submit} key={mode} className="anim-page-in mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <div className="relative">
            <p className="font-inter-semibold text-[11px] leading-[16.5px] tracking-[1.8px] text-[#8b6532]">HOLA! HELLO! KAMUSTA!</p>
            <h1 className="font-inter-bold mt-[23.5px] text-[36px] tracking-[-1.6px] sm:text-[42px]">
              <span className="block leading-[47.04px] text-[#ffb545]">{signup ? 'Join the ' : 'Welcome to '}</span>
              <span className="block leading-[47.04px] text-[#f77d31]">Gradey!</span>
            </h1>
            <p className="font-inter-regular mt-[19px] text-[16px] leading-[24px] text-[#77664f]">{signup ? 'Start at Level 0 and pick your class.' : 'Ready when you are, friend!'}</p>
            <div aria-hidden className="absolute right-[22px] top-[-13.27px] h-[150px] w-[116px] sm:h-[195.879px] sm:w-[151.515px]">
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <img alt="" className="pixelated absolute left-0 top-[-8.19%] h-full w-[90.2%] max-w-none" src="/assets/923484e6d8bfe31d.png" />
              </div>
            </div>
          </div>

          <div className="mt-[19px] flex flex-col gap-[23px]">
            {signup && (
              <label className="flex flex-col gap-[6px]">
                <span className={label}>Username</span>
                <input required autoComplete="username" placeholder="e.g. GradeyUser_2026" value={form.username} onChange={set('username')} className={field} />
              </label>
            )}
            <label className="flex flex-col gap-[6px]">
              <span className={label}>Email address</span>
              <input required type={signup ? 'email' : 'text'} autoComplete={signup ? 'email' : 'username'} placeholder="you@example.com" value={form.email} onChange={set('email')} className={field} />
            </label>
            <div className="flex flex-col gap-[6px]">
              <label className="flex flex-col gap-[6px]">
                <span className={label}>Password</span>
                <input required type="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 6 characters' : 'Enter your password'} value={form.password} onChange={set('password')} className={field} />
              </label>
              {!signup && (
                <button type="button" onClick={() => setNotice((n) => !n)} className="font-inter-medium mt-[2px] cursor-pointer self-end text-right text-[13px] leading-[19.5px] text-[#6c5637] hover:underline">
                  Forgot password?
                </button>
              )}
              {notice && (
                <p className="font-inter-regular rounded-[10px] bg-[#fff3d1] px-3 py-2 text-[13px] leading-[19px] text-[#6c5637]">
                  Password resets aren't automated yet. Email{' '}
                  <a className="font-inter-semibold underline" href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('[Gradey] Password reset')}`}>
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  from your account email and we'll help you back in.
                </p>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="font-inter-medium mt-4 rounded-[10px] bg-[#fbe4e1] px-3 py-2 text-[13px] text-[#7a2117]">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="font-inter-semibold mt-[24px] h-[54px] w-full cursor-pointer rounded-[12px] bg-[#2c293e] text-[15px] leading-[22.5px] text-white shadow-[0px_4px_10px_0px_#2c293e26] transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60">
            {busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
          </button>

          <div className="mt-[22px] flex items-center gap-[10px]">
            <span className="h-px flex-1 bg-[#e5dbc8]" />
            <span className="font-inter-regular w-[130px] text-center text-[13px] leading-[19.5px] text-[#77664f]">or continue with</span>
            <span className="h-px flex-1 bg-[#e5dbc8]" />
          </div>
          <button type="button" onClick={() => switchMode(signup ? 'signin' : 'signup')} className="font-inter-medium mt-[22px] h-[54px] w-full cursor-pointer rounded-[10px] border border-[#ddd2bf] bg-[#fffbf2] text-[15px] leading-[22.5px] text-[#2c293e] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white active:scale-[0.98]">
            {signup ? 'Log in with email' : 'Email'}
          </button>

          <p className="font-inter-regular mt-[24px] text-center text-[12px] leading-[20.4px] text-[#77664f]">
            By continuing, you agree to our <span className="underline">Terms of Service</span>
            <br />
            and <span className="underline">Privacy Policy</span>.
          </p>
        </form>

        <div className="mx-auto w-full max-w-[488px] pb-[40px]">
          <button type="button" onClick={() => go('landing')} className="font-inter-medium cursor-pointer whitespace-pre text-[13px] leading-[19.5px] text-[#77664f] hover:text-[#2c293e]">
            {'←  '}
            <span className="underline">Back to home</span>
          </button>
        </div>
      </div>
    </div>
  )
}
