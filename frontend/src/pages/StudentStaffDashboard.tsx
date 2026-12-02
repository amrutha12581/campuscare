import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

const statusCards = [
  { key: 'PENDING', label: 'Pending', color: 'amber' },
  { key: 'IN_PROGRESS', label: 'In Progress', color: 'sky' },
  { key: 'RESOLVED', label: 'Resolved', color: 'green' },
] as const

export default function StudentStaffDashboard() {
  const { user, token, loginIdentifier } = useAuth()
  const summary = useQuery({ queryKey: ['dashboard', loginIdentifier], queryFn: () => api.dashboard.summary(token!), enabled: Boolean(token) })
  const recent = useQuery({ queryKey: ['recent-complaints', loginIdentifier], queryFn: () => api.complaints.list(token!, { page: 1, page_size: 100 }) , enabled: Boolean(token) })
  const recentItems = [...(recent.data?.items || [])].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 5)
  const identifierLabel = user?.role === 'STUDENT' ? 'USN' : 'PNO'

  return <div className="space-y-7">
    <section className="rounded-3xl bg-gradient-to-r from-[#12345a] to-[#1f5b91] p-6 text-white shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-blue-200">Your Campus Care dashboard</p>
      <h2 className="mt-3 text-3xl font-semibold tracking-tight">Welcome, {user?.name}</h2>
      <p className="mt-2 text-sm text-blue-100">{identifierLabel}: {loginIdentifier || 'Shown for this session'}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/complaints/new" className="primary-button border border-white/20 bg-white text-[#12345a] hover:bg-blue-50">New complaint</Link>
        <Link to="/complaints" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">View my complaints</Link>
      </div>
    </section>

    {summary.isPending ? <Loading label="Loading your complaint counts…" /> : summary.isError ? <ErrorPanel message="Your dashboard counts are unavailable. Check the backend and refresh." /> : <section aria-label="Complaint counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <CountCard label="Visible complaints" value={summary.data.total} color="blue" />
      {statusCards.map((card) => <CountCard key={card.key} label={card.label} value={summary.data.by_status[card.key] || 0} color={card.color} />)}
    </section>}

    <section>
      <div className="mb-4 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-blue-700">Latest updates</p><h2 className="mt-1 text-xl font-semibold text-slate-950">Recent complaints</h2></div><Link to="/complaints" className="text-sm font-semibold text-blue-800 underline underline-offset-4">See all</Link></div>
      {recent.isPending ? <Loading label="Loading recent complaints…" /> : recent.isError ? <ErrorPanel message="Recent complaints could not be loaded." /> : recentItems.length === 0 ? <EmptyPanel title="No complaints yet" message="When you submit a complaint, you can track every update here." /> : <div className="space-y-3">{recentItems.map((item) => <Link key={item.id} to={`/complaints/${item.id}`} className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md focus-visible:ring-4 focus-visible:ring-blue-100">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.complaint_code} · {new Date(item.created_at).toLocaleDateString()}</p><h3 className="mt-1 truncate font-semibold text-slate-900">{item.title}</h3></div><div className="flex shrink-0 flex-wrap gap-2">{item.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={item.status} />}<PriorityBadge priority={item.current_priority} /></div></div>
      </Link>)}</div>}
    </section>
  </div>
}

function CountCard({ label, value, color }: { label: string; value: number; color: 'amber' | 'sky' | 'green' | 'blue' }) {
  const style = { amber: 'bg-amber-50 text-amber-900', sky: 'bg-sky-50 text-sky-900', green: 'bg-emerald-50 text-emerald-900', blue: 'bg-blue-50 text-blue-900' }
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-600">{label}</p><p className={`mt-3 inline-flex min-w-12 items-center justify-center rounded-xl px-3 py-1.5 text-2xl font-semibold ${style[color]}`}>{value}</p></article>
}

function Loading({ label }: { label: string }) { return <div role="status" className="rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-600">{label}</div> }
function ErrorPanel({ message }: { message: string }) { return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{message}</p> }
function EmptyPanel({ title, message }: { title: string; message: string }) { return <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center"><h3 className="font-semibold text-slate-900">{title}</h3><p className="mt-2 text-sm text-slate-600">{message}</p></div> }
