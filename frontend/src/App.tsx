import { FormEvent, useState } from 'react'

type AuthUser = {
  id: number
  name: string
  role: 'STUDENT' | 'STAFF' | 'PROCTOR' | 'HOD' | 'PRINCIPAL'
  department: string | null
  must_change_password: boolean
}

type LoginResult = {
  access_token: string
  token_type: 'bearer'
  user: AuthUser
}

async function responseMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => null)
  return typeof body?.detail === 'string' ? body.detail : 'The request could not be completed. Please try again.'
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [token, setToken] = useState('')
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login_id: loginId, password }),
      })
      if (!response.ok) throw new Error(await responseMessage(response))
      const result = (await response.json()) as LoginResult
      setUser(result.user)
      setToken(result.access_token)
      setMessage(result.user.must_change_password ? '' : `Signed in as ${result.user.role}.`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Sign in failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ current_password: password, new_password: newPassword }),
      })
      if (!response.ok) throw new Error(await responseMessage(response))
      setUser((current) => current ? { ...current, must_change_password: false } : current)
      setPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Password changed. You are signed in.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Password change failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  function signOut() {
    setUser(null)
    setToken('')
    setPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setMessage('You have signed out.')
    setError('')
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 sm:px-10 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-700 text-lg font-bold text-white">C</div>
          <div><p className="text-sm font-semibold tracking-wide text-blue-700">CAMPUS CARE</p><p className="text-xs text-slate-500">College complaint management</p></div>
        </header>

        <section className="mt-12 grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:mt-16 md:grid-cols-[1.1fr_.9fr]">
          <div className="bg-blue-950 px-7 py-10 text-white sm:px-10 sm:py-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">A clearer way to be heard</p>
            <h1 className="mt-4 max-w-lg text-4xl font-bold leading-tight sm:text-5xl">Your campus concerns, moving in the right direction.</h1>
            <p className="mt-5 max-w-lg leading-7 text-blue-100">Sign in to register a concern and follow its progress with the right college authority.</p>
          </div>

          <div className="px-7 py-9 sm:px-10 sm:py-12">
            {!user ? (
              <>
                <h2 className="text-2xl font-bold text-slate-900">Sign in</h2>
                <p className="mt-2 text-sm text-slate-600">Use your student USN or staff PNO.</p>
                <form className="mt-7 space-y-5" onSubmit={login}>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="login-id">USN / PNO</label>
                    <input id="login-id" autoComplete="username" required maxLength={128} value={loginId} onChange={(event) => setLoginId(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="password">Password</label>
                    <input id="password" type="password" autoComplete="current-password" required maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                  </div>
                  {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                  {message && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
                  <button disabled={busy} className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
                    {busy ? 'Signing in…' : 'Sign in'}
                  </button>
                </form>
              </>
            ) : user.must_change_password ? (
              <>
                <h2 className="text-2xl font-bold text-slate-900">Set a new password</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">Your first-time password must be changed before you can continue.</p>
                <form className="mt-7 space-y-5" onSubmit={changePassword}>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="new-password">New password</label>
                    <input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                    <p className="mt-1 text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700" htmlFor="confirm-password">Confirm new password</label>
                    <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
                  </div>
                  {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
                  {message && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
                  <button disabled={busy} className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
                    {busy ? 'Saving…' : 'Change password'}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex min-h-64 flex-col justify-center">
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">Signed in</p>
                <h2 className="mt-3 text-2xl font-bold text-slate-900">Welcome, {user.name}</h2>
                <p className="mt-2 text-slate-600">{user.role}{user.department ? ` · ${user.department}` : ''}</p>
                <p role="status" className="mt-5 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>
                <button onClick={signOut} className="mt-6 self-start rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50">Sign out</button>
              </div>
            )}
          </div>
        </section>
        <p className="mt-5 text-center text-xs text-slate-500">Your login ID is your USN (students) or PNO (staff).</p>
      </div>
    </main>
  )
}
