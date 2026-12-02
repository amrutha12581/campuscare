import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

const counts = ['PENDING', 'IN_PROGRESS', 'RESOLVED'] as const

export default function WorkspacePage({ mode }: { mode: 'overview' | 'complaints' | 'new' | 'students' }) {
  const { user, token, loginIdentifier } = useAuth()
  const summary = useQuery({ queryKey: ['dashboard', loginIdentifier], queryFn: () => api.dashboard.summary(token!), enabled: mode === 'overview' && Boolean(token) })
  const complaintQuery = useQuery({ queryKey: ['complaints', loginIdentifier], queryFn: () => api.complaints.list(token!), enabled: mode === 'complaints' && Boolean(token) })

  if (mode === 'new') return <EmptyPanel title="Complaint submission is the next step" message="Your signed-in account is ready. The complaint form will be added in the complaint workflow step." />
  if (mode === 'students') return <EmptyPanel title="Student assignment workspace" message="Your role-based student workspace is ready. Assignment actions will be added in the Proctor workflow step." />

  if (mode === 'complaints') {
    if (complaintQuery.isPending) return <LoadingPanel label="Loading complaints…" />
    if (complaintQuery.isError) return <EmptyPanel title="Complaints are unavailable" message="Refresh this page after checking that the backend is running." />
    const items = complaintQuery.data.items
    if (items.length === 0) return <EmptyPanel title="No complaints to show yet" message="When a complaint is submitted or assigned to your account, it will appear here." />
    return <section aria-label="Complaint list" className="space-y-3">{items.map((complaint) => <article key={complaint.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{complaint.complaint_code}</p><h2 className="mt-1 font-semibold text-slate-900">{complaint.title}</h2><p className="mt-1 line-clamp-2 text-sm text-slate-600">{complaint.description}</p></div>
      <div className="mt-4 flex flex-wrap gap-2 sm:ml-5 sm:mt-0 sm:justify-end">{complaint.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={complaint.status} />}<PriorityBadge priority={complaint.current_priority} /></div>
    </article>)}</section>
  }

  if (summary.isPending) return <LoadingPanel label="Loading your overview…" />
  if (summary.isError) return <EmptyPanel title="Your overview could not load" message="Refresh this page after checking that the backend is running." />
  return <>
    <section className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Complaint summary">
      <SummaryCard label="Visible complaints" value={summary.data.total} accent="blue" />
      {counts.map((status) => <SummaryCard key={status} label={status === 'PENDING' ? 'Pending' : status === 'IN_PROGRESS' ? 'In Progress' : 'Resolved'} value={summary.data.by_status[status] || 0} accent={status === 'RESOLVED' ? 'green' : status === 'PENDING' ? 'amber' : 'sky'} />)}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.15em] text-blue-700">Your workspace</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Welcome, {user?.name}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">This overview reflects complaints visible to your account. Each complaint stays with its assigned authority until it is updated or escalated.</p>
      <div className="mt-6 flex flex-wrap gap-2">{(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const).map((priority) => <PriorityBadge key={priority} priority={priority} />)}</div>
    </section>
  </>
}

function SummaryCard({ label, value, accent }: { label: string; value: number; accent: 'blue' | 'green' | 'amber' | 'sky' }) {
  const styles = { blue: 'bg-blue-50 text-blue-800', green: 'bg-emerald-50 text-emerald-800', amber: 'bg-amber-50 text-amber-900', sky: 'bg-sky-50 text-sky-900' }
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-600">{label}</p><p className={`mt-3 inline-flex min-w-12 items-center justify-center rounded-xl px-3 py-1.5 text-2xl font-semibold ${styles[accent]}`}>{value}</p></article>
}

function EmptyPanel({ title, message }: { title: string; message: string }) {
  return <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><div aria-hidden="true" className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-lg text-slate-500">—</div><h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{message}</p></section>
}

function LoadingPanel({ label }: { label: string }) {
  return <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600" role="status"><span className="mr-2 inline-block animate-pulse text-blue-700">●</span>{label}</div>
}
