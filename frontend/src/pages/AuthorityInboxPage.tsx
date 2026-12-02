import { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Category, ComplaintFilters, Priority, api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

const priorityRank: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
const categories: [Category | '', string][] = [['', 'All categories'], ['ACADEMIC', 'Academic'], ['STUDENT_RELATED', 'Student-related'], ['DEPARTMENT', 'Department'], ['INFRASTRUCTURE', 'Infrastructure'], ['OTHER', 'Other']]

export default function AuthorityInboxPage() {
  const { user, token, loginIdentifier } = useAuth()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<Category | ''>('')
  const [withdrawn, setWithdrawn] = useState<ComplaintFilters['withdrawn']>('active')
  const term = useDeferredValue(search)
  const query = useQuery({ queryKey: ['complaints', loginIdentifier, 'authority', term, category, withdrawn], queryFn: () => api.complaints.list(token!, { search: term, category, withdrawn, page: 1, page_size: 100 }), enabled: Boolean(token), refetchInterval: 30000 })
  const rows = useMemo(() => [...(query.data?.items || [])].sort((a, b) => priorityRank[a.current_priority] - priorityRank[b.current_priority] || Date.parse(a.created_at) - Date.parse(b.created_at)), [query.data])
  const title = user?.role === 'PRINCIPAL' ? 'Referred complaints' : user?.role === 'HOD' ? 'Department complaints' : 'Assigned complaints'

  return <div className="space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-lg font-semibold text-slate-950">{title}</h2><p className="mt-1 text-sm text-slate-600">Only complaints in your authorized scope appear here. The list refreshes every 30 seconds.</p><div className="mt-4 grid gap-3 sm:grid-cols-3">
      <div><label className="filter-label" htmlFor="inbox-search">Search</label><input id="inbox-search" className="form-input mt-1" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Reference, title, or description" /></div>
      <div><label className="filter-label" htmlFor="inbox-category">Category</label><select id="inbox-category" className="form-input mt-1" value={category} onChange={(e) => setCategory(e.target.value as Category | '')}>{categories.map(([value, label]) => <option key={value || 'all'} value={value}>{label}</option>)}</select></div>
      <div><label className="filter-label" htmlFor="inbox-withdrawn">Complaint state</label><select id="inbox-withdrawn" className="form-input mt-1" value={withdrawn || 'active'} onChange={(e) => setWithdrawn(e.target.value as ComplaintFilters['withdrawn'])}><option value="active">Active complaints</option><option value="withdrawn">Withdrawn complaints</option></select></div>
    </div></section>
    {query.isPending ? <p role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600">Loading your authorized inbox…</p> : query.isError ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">The inbox could not be loaded. Please refresh and try again.</p> : rows.length === 0 ? <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h3 className="font-semibold text-slate-900">No complaints match these filters</h3><p className="mt-2 text-sm text-slate-600">New complaints within your access scope will appear here.</p></section> : <section aria-label="Authorized complaints" className="space-y-3">{rows.map((item) => <Link key={item.id} to={`/complaints/${item.id}`} className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.complaint_code} · {new Date(item.created_at).toLocaleDateString()}</p><h3 className="mt-1 truncate font-semibold text-slate-950">{item.title}</h3><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p><div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500"><span>{categoryLabel(item.selected_category)}</span>{item.assigned_authority_name && <span>Assigned to {item.assigned_authority_name}</span>}{item.is_escalated && <span className="font-semibold text-violet-800">Forwarded</span>}{item.access_level === 'READ' && <span className="font-semibold text-amber-800">Read-only</span>}{item.unread_message_count ? <span className="font-bold text-blue-800">{item.unread_message_count} unread message{item.unread_message_count === 1 ? '' : 's'}</span> : null}{item.is_edited && <span className="font-semibold text-violet-800">Edited</span>}</div></div><div className="flex shrink-0 flex-wrap gap-2">{item.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={item.status} />}<PriorityBadge priority={item.current_priority} /></div></div></Link>)}</section>}
    {query.data && <p className="text-sm text-slate-500">Showing {rows.length} of {query.data.total} visible complaint{query.data.total === 1 ? '' : 's'}.</p>}
  </div>
}

function categoryLabel(value: Category): string { return ({ ACADEMIC: 'Academic', STUDENT_RELATED: 'Student-related', DEPARTMENT: 'Department', INFRASTRUCTURE: 'Infrastructure', OTHER: 'Other' })[value] }
