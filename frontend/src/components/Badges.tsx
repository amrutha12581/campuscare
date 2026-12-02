import { ComplaintStatus, Priority } from '../api/client'

const statusStyles: Record<ComplaintStatus, string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  IN_PROGRESS: 'border-sky-200 bg-sky-50 text-sky-800',
  RESOLVED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
}
const priorityStyles: Record<Priority, string> = {
  LOW: 'border-slate-200 bg-slate-100 text-slate-700',
  MEDIUM: 'border-blue-200 bg-blue-50 text-blue-800',
  HIGH: 'border-orange-200 bg-orange-50 text-orange-800',
  CRITICAL: 'border-rose-200 bg-rose-50 text-rose-800',
}
const base = 'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold'
const statusLabel: Record<ComplaintStatus, string> = { PENDING: 'Pending', IN_PROGRESS: 'In Progress', RESOLVED: 'Resolved' }
const priorityLabel: Record<Priority, string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', CRITICAL: 'Critical' }

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return <span className={`${base} ${statusStyles[status]}`}>{statusLabel[status]}</span>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`${base} ${priorityStyles[priority]}`}>{priorityLabel[priority]} priority</span>
}

export function WithdrawnBadge() {
  return <span className={`${base} border-violet-200 bg-violet-50 text-violet-800`}>Withdrawn</span>
}
