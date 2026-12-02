import { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Role } from '../api/client'
import { useAuth } from '../auth/AuthProvider'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isRestoring } = useAuth()
  const location = useLocation()
  if (isRestoring) return <div className="grid min-h-screen place-items-center" role="status">Loading your secure session…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.must_change_password && location.pathname !== '/change-password') return <Navigate to="/change-password" replace />
  return <>{children}</>
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, isRestoring } = useAuth()
  if (isRestoring) return <div className="grid min-h-screen place-items-center" role="status">Loading your secure session…</div>
  if (user) return <Navigate to={user.must_change_password ? '/change-password' : '/'} replace />
  return <>{children}</>
}

export function RoleGuard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return roles.includes(user.role) ? <>{children}</> : <section className="rounded-2xl border border-slate-200 bg-white p-8" role="alert"><h1 className="text-xl font-semibold text-slate-900">This page is not available for your role</h1><p className="mt-2 text-sm text-slate-600">Your Campus Care access is limited to the workspace assigned to your role.</p></section>
}
