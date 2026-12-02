import { FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthProvider'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const signIn = useMutation({ mutationFn: () => login(loginId.trim().toUpperCase(), password) })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const user = await signIn.mutateAsync()
      const destination = (location.state as { from?: string } | null)?.from || '/'
      navigate(user.must_change_password ? '/change-password' : destination, { replace: true })
    } catch {
      // The global mutation handler announces the same error; this page keeps focus on the form.
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6fb] px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto grid min-h-[min(48rem,calc(100vh-4rem))] max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_24px_80px_-40px_rgba(20,48,84,.35)] lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#12345a] p-8 text-white sm:p-12 lg:p-14">
          <div aria-hidden="true" className="absolute -right-32 -top-32 h-96 w-96 rounded-full border-[52px] border-white/5" />
          <div className="relative">
            <BrandMark light />
            <p className="mt-16 text-xs font-bold uppercase tracking-[.22em] text-blue-200">A campus that listens</p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Every concern deserves a clear path forward.</h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-blue-100">Campus Care helps students and staff raise concerns, reach the right authority, and follow each update.</p>
          </div>
          <p className="relative mt-16 text-sm text-blue-200">A clear record. The right people. Every step visible.</p>
        </section>

        <section className="flex items-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <p className="text-sm font-semibold text-blue-700">WELCOME TO CAMPUS CARE</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">Sign in to continue</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Access your complaint workspace with your college login.</p>

            <form className="mt-8 space-y-5" onSubmit={submit}>
              <div>
                <label className="block text-sm font-semibold text-slate-800" htmlFor="login-id">USN / PNO</label>
                <input id="login-id" name="username" autoComplete="username" required maxLength={128} value={loginId} onChange={(event) => setLoginId(event.target.value.toUpperCase())} className="form-input mt-2" />
                <p id="login-help" className="mt-2 text-xs text-slate-500">Students use USN, staff use PNO</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800" htmlFor="password">Password</label>
                <div className="relative mt-2">
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} className="form-input pr-20" />
                  <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} className="absolute inset-y-0 right-0 rounded-r-xl px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600">{showPassword ? 'Hide' : 'Show'}</button>
                </div>
              </div>
              {signIn.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{signIn.error.message}</p>}
              <button disabled={signIn.isPending} className="primary-button w-full">{signIn.isPending ? 'Signing in…' : 'Sign in securely'}</button>
            </form>
            <p className="mt-6 text-center text-xs leading-5 text-slate-500">Your first sign in may ask you to change your temporary password.</p>
          </div>
        </section>
      </div>
    </main>
  )
}

export function BrandMark({ light = false }: { light?: boolean }) {
  return <div className="flex items-center gap-3">
    <div className={`grid h-11 w-11 place-items-center rounded-2xl text-sm font-black tracking-tight ${light ? 'bg-white text-[#12345a]' : 'bg-[#12345a] text-white'}`}>CC</div>
    <div><p className={`text-sm font-bold tracking-wide ${light ? 'text-white' : 'text-[#12345a]'}`}>CAMPUS CARE</p><p className={`mt-0.5 text-xs ${light ? 'text-blue-200' : 'text-slate-500'}`}>College complaint portal</p></div>
  </div>
}
