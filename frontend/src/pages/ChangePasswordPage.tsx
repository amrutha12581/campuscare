import { FormEvent, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useToast } from '../toast/ToastProvider'
import { BrandMark } from './LoginPage'

export default function ChangePasswordPage() {
  const { changePassword, user, logout } = useAuth()
  const navigate = useNavigate()
  const { show } = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const mutation = useMutation({ mutationFn: () => changePassword(current, next) })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (next !== confirm) {
      mutation.reset()
      show('The new passwords do not match.', 'error')
      return
    }
    try {
      await mutation.mutateAsync()
      show('Your password has been changed. Sign in again with your new password.', 'success')
      navigate('/login', { replace: true })
    } catch {
      // Global mutation feedback is also shown as an accessible toast.
    }
  }

  return <main className="min-h-screen bg-[#f3f6fb] px-4 py-8 sm:grid sm:place-items-center">
    <section className="mx-auto w-full max-w-xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-panel sm:p-10">
      <BrandMark />
      <div className="mt-9 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h1 className="text-xl font-semibold text-amber-950">Set a new password</h1>
        <p className="mt-1 text-sm leading-6 text-amber-900">Your account requires a password change before you can continue{user?.name ? `, ${user.name}` : ''}.</p>
      </div>
      <form className="mt-7 space-y-5" onSubmit={submit}>
        <Field id="current-password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <Field id="new-password" label="New password" value={next} onChange={setNext} autoComplete="new-password" minLength={8} />
        <p className="-mt-3 text-xs text-slate-500">Use at least 8 characters, including a letter and a number.</p>
        <Field id="confirm-password" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" minLength={8} />
        {mutation.error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{mutation.error.message}</p>}
        <button className="primary-button w-full" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save new password'}</button>
      </form>
      <button className="mt-5 w-full text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900" onClick={() => { logout(); navigate('/login', { replace: true }) }}>Sign out instead</button>
    </section>
  </main>
}

function Field({ id, label, value, onChange, autoComplete, minLength }: { id: string; label: string; value: string; onChange: (value: string) => void; autoComplete: string; minLength?: number }) {
  return <div>
    <label className="block text-sm font-semibold text-slate-800" htmlFor={id}>{label}</label>
    <input className="form-input mt-2" id={id} type="password" value={value} onChange={(event) => onChange(event.target.value)} autoComplete={autoComplete} required minLength={minLength} maxLength={128} />
  </div>
}
