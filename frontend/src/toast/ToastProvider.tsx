import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { ToastPayload } from './toastEvents'

type Toast = ToastPayload & { id: number }
type ToastContextValue = { show: (message: string, kind?: ToastPayload['kind']) => void }
const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((message: string, kind: ToastPayload['kind'] = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, message, kind }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500)
  }, [])

  useEffect(() => {
    const onToast = (event: Event) => {
      const payload = (event as CustomEvent<ToastPayload>).detail
      if (payload?.message) show(payload.message, payload.kind)
    }
    window.addEventListener('campuscare:toast', onToast)
    return () => window.removeEventListener('campuscare:toast', onToast)
  }, [show])

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div aria-live="polite" aria-relevant="additions" className="fixed right-4 top-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map((toast) => <div key={toast.id} role={toast.kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm shadow-lg ${toast.kind === 'error' ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-emerald-200 bg-emerald-50 text-emerald-900'}`}>{toast.message}</div>)}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
