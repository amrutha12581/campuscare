import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ComplaintFilters, ComplaintStatus, Priority, api } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

export default function MyComplaintsPage() {
  const { user, token, loginIdentifier } = useAuth()
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [status, setStatus] = useState<ComplaintStatus | ''>('')
  const [priority, setPriority] = useState<Priority | ''>('')
  const [withdrawn, setWithdrawn] = useState<ComplaintFilters['withdrawn']>('active')
  const [page, setPage] = useState(1)
  const query = useQuery({ queryKey: ['complaints', loginIdentifier, deferredSearch, status, priority, withdrawn, page], queryFn: () => api.complaints.list(token!, { search: deferredSearch, status, priority, withdrawn, page, page_size: 10 }), enabled: Boolean(token) })

  function changeFilter<T>(setter: (value: T) => void, value: T) { setter(value); setPage(1) }

  return <div className="space-y-5">
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="xl:col-span-1"><label htmlFor="complaint-search" className="filter-label">Search</label><input id="complaint-search" className="form-input mt-1" value={search} onChange={(event) => changeFilter(setSearch, event.target.value)} placeholder="Title, description, or reference" /></div>
        <FilterSelect id="status-filter" label="Status" value={status} onChange={(value) => changeFilter(setStatus, value as ComplaintStatus | '')} options={[['', 'All statuses'], ['PENDING', 'Pending'], ['IN_PROGRESS', 'In Progress'], ['RESOLVED', 'Resolved']]} />
        <FilterSelect id="priority-filter" label="Priority" value={priority} onChange={(value) => changeFilter(setPriority, value as Priority | '')} options={[['', 'All priorities'], ['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High'], ['CRITICAL', 'Critical']]} />
        <FilterSelect id="withdrawn-filter" label="Complaint state" value={withdrawn || ''} onChange={(value) => changeFilter(setWithdrawn, value as ComplaintFilters['withdrawn'])} options={[['active', 'Active complaints'], ['withdrawn', 'Withdrawn complaints']]} />
      </div>
    </section>
    {query.isPending ? <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading complaints…</div> : query.isError ? <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Complaints could not be loaded. Check the backend and try again.</div> : query.data.items.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><h2 className="font-semibold text-slate-900">No matching complaints</h2><p className="mt-2 text-sm text-slate-600">Try changing the filters, or submit a new complaint.</p></div> : <div className="space-y-3">{query.data.items.map((item) => <Link key={item.id} to={`/complaints/${item.id}`} className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.complaint_code} · {new Date(item.created_at).toLocaleDateString()}</p><h2 className="mt-1 truncate font-semibold text-slate-950">{item.title}</h2><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p></div><div className="flex shrink-0 flex-wrap gap-2">{item.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={item.status} />}<PriorityBadge priority={item.current_priority} /></div></div></Link>)}</div>}
    {query.data && <nav aria-label="Complaint pages" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-sm text-slate-600">Page {page} · {query.data.total} complaint{query.data.total === 1 ? '' : 's'}</p><div className="flex gap-2"><button className="secondary-button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="secondary-button" disabled={page * query.data.page_size >= query.data.total} onClick={() => setPage((value) => value + 1)}>Next</button></div></nav>}
  </div>
}

function FilterSelect({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <div><label htmlFor={id} className="filter-label">{label}</label><select id={id} className="form-input mt-1" value={value} onChange={(event) => onChange(event.target.value)}>{options.map(([optionValue, text]) => <option key={optionValue || 'empty'} value={optionValue}>{text}</option>)}</select></div>
}
