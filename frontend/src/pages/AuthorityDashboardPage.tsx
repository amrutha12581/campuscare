import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

const statuses = [['PENDING', 'Pending'], ['IN_PROGRESS', 'In Progress'], ['RESOLVED', 'Resolved']] as const
const priorities = [['CRITICAL', 'Critical'], ['HIGH', 'High'], ['MEDIUM', 'Medium'], ['LOW', 'Low']] as const

export default function AuthorityDashboardPage() {
  const { user, token, loginIdentifier } = useAuth()
  const summary = useQuery({ queryKey: ['dashboard', loginIdentifier], queryFn: () => api.dashboard.summary(token!), enabled: Boolean(token) })
  const inbox = useQuery({ queryKey: ['complaints', loginIdentifier, 'dashboard'], queryFn: () => api.complaints.list(token!, { withdrawn: 'active', page: 1, page_size: 100 }), enabled: Boolean(token) })
  const isHod = user?.role === 'HOD'
  const title = isHod ? 'Department overview' : user?.role === 'PRINCIPAL' ? 'College overview' : 'Proctor overview'
  if (summary.isPending || inbox.isPending) return <p role="status" className="rounded-2xl bg-white p-8 text-center">Loading your authorized dashboard…</p>
  if (summary.isError || inbox.isError) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">Your dashboard is unavailable. Check the connection and refresh.</p>
  const forwarded = (inbox.data?.items || []).filter((item) => item.is_escalated && item.access_level === 'READ')

  return <div className="space-y-6">
    <div><p className="text-xs font-bold uppercase tracking-[.15em] text-blue-700">Authorized scope</p><h2 className="mt-1 text-2xl font-semibold text-slate-950">{title}</h2><p className="mt-2 text-sm text-slate-600">These figures are calculated only from complaints visible to your account.</p></div>
    <section aria-label="Complaint summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Visible active complaints" value={summary.data.total} /><SummaryCard label="Pending" value={summary.data.by_status.PENDING || 0} /><SummaryCard label="In Progress" value={summary.data.by_status.IN_PROGRESS || 0} /><SummaryCard label="Resolved" value={summary.data.by_status.RESOLVED || 0} /></section>
    {isHod ? <section aria-label="Department category statistics" className="grid gap-3 sm:grid-cols-2"><SummaryCard label="Department complaints" value={summary.data.by_category?.DEPARTMENT || 0} /><SummaryCard label="Infrastructure complaints" value={summary.data.by_category?.INFRASTRUCTURE || 0} /></section> : <section aria-label="Priority summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{priorities.map(([key, label]) => <SummaryCard key={key} label={`${label} priority`} value={summary.data.by_priority[key] || 0} />)}</section>}
    {isHod && <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-semibold text-slate-950">Items forwarded to the Principal</h3><p className="mt-1 text-sm text-slate-600">These remain visible as read-only history.</p></div><Link to="/complaints" className="text-sm font-semibold text-blue-800 underline">Open department inbox</Link></div>{forwarded.length === 0 ? <p className="mt-4 text-sm text-slate-500">No forwarded items in your visible scope.</p> : <ul className="mt-4 divide-y divide-slate-100">{forwarded.slice(0, 5).map((item) => <li key={item.id}><Link to={`/complaints/${item.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><span className="font-semibold text-slate-900">{item.complaint_code} · {item.title}</span><span className="ml-2 text-xs text-slate-500">Read-only</span></span>{item.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={item.status} />}</Link></li>)}</ul>}</section>}
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-950">Priority snapshot</h3><p className="mt-1 text-sm text-slate-600">Active complaints visible in your scope.</p></div><Link to="/complaints" className="text-sm font-semibold text-blue-800 underline">Open inbox</Link></div><div className="mt-4 flex flex-wrap gap-2">{priorities.map(([key]) => <PriorityBadge key={key} priority={key} />)}</div></section>
  </div>
}

function SummaryCard({ label, value }: { label: string; value: number }) { return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-600">{label}</p><p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p></article> }
