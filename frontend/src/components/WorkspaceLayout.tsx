import { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Role } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { BrandMark } from '../pages/LoginPage'
import { NotificationsBell } from './NotificationsBell'

type MenuItem = { label: string; path: string }
const menus: Record<Role, MenuItem[]> = {
  STUDENT: [{ label: 'Overview', path: '/' }, { label: 'My complaints', path: '/complaints' }, { label: 'New complaint', path: '/complaints/new' }],
  STAFF: [{ label: 'Overview', path: '/' }, { label: 'My complaints', path: '/complaints' }, { label: 'New complaint', path: '/complaints/new' }],
  PROCTOR: [{ label: 'Overview', path: '/' }, { label: 'Complaints', path: '/complaints' }, { label: 'New complaint', path: '/complaints/new' }, { label: 'My students', path: '/students' }],
  HOD: [{ label: 'Overview', path: '/' }, { label: 'Department complaints', path: '/complaints' }],
  PRINCIPAL: [{ label: 'Overview', path: '/' }, { label: 'Referred complaints', path: '/complaints' }],
}
const titles: Record<string, string> = {
  '/': 'Overview', '/complaints': 'Complaints', '/complaints/new': 'New complaint', '/students': 'My students',
}

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const title = titles[location.pathname] || (location.pathname.endsWith('/edit') ? 'Edit complaint' : /^\/complaints\/\d+$/.test(location.pathname) ? 'Complaint details' : location.pathname === '/complaints/submitted' ? 'Complaint submitted' : 'Campus Care')
  const menu = user ? menus[user.role] : []

  return <div className="min-h-screen bg-[#f3f6fb] lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
    <aside className="border-b border-slate-200 bg-white px-4 py-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
      <BrandMark />
      <p className="mb-2 mt-8 hidden px-3 text-[11px] font-bold uppercase tracking-[.15em] text-slate-400 lg:block">Workspace</p>
      <nav aria-label={`${user?.role || 'User'} navigation`} className="mt-4 flex gap-1 overflow-x-auto lg:mt-0 lg:flex-col">
        {menu.map((item) => <NavLink end={item.path === '/'} key={item.path} to={item.path} className={({ isActive }) => `whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>{item.label}</NavLink>)}
      </nav>
      <div className="hidden rounded-2xl bg-slate-50 p-4 lg:absolute lg:bottom-6 lg:left-5 lg:right-5 lg:block">
        <p className="text-xs font-semibold text-slate-500">Need help?</p><p className="mt-1 text-xs leading-5 text-slate-500">Contact your department office for account support.</p>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-8 lg:px-10">
        <div><p className="text-xs font-medium text-slate-500">Campus Care / {title}</p><h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">{title}</h1></div>
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden text-right sm:block"><p className="text-sm font-semibold text-slate-800">{user?.name}</p><p className="text-xs text-slate-500">{user?.role}{user?.department ? ` · ${user.department}` : ''}</p></div>
          <div aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-full bg-blue-100 text-sm font-bold text-blue-900">{user?.name?.trim().slice(0, 1).toUpperCase() || 'U'}</div>
          <NotificationsBell />
          <button className="secondary-button px-3 py-2 text-sm" onClick={logout}>Log out</button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8 lg:px-10" id="main-content">{children}</main>
    </div>
  </div>
}
