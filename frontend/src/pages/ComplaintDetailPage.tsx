import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api, Complaint, HistoryEvent, Message } from '../api/client'
import { useAuth } from '../auth/AuthProvider'
import { PriorityBadge, StatusBadge, WithdrawnBadge } from '../components/Badges'

type Tab = 'details' | 'messages' | 'history'

export default function ComplaintDetailPage() {
  const { complaintId } = useParams()
  const id = Number(complaintId)
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('details')
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const detail = useQuery({ queryKey: ['complaint', id], queryFn: () => api.complaints.detail(id, token!), enabled: Boolean(token) && Number.isFinite(id) })
  const messages = useQuery({ queryKey: ['complaint-messages', id], queryFn: () => api.workflow.messages(id, token!), enabled: tab === 'messages' && Boolean(token) })
  const history = useQuery({ queryKey: ['complaint-history', id], queryFn: () => api.workflow.history(id, token!), enabled: tab === 'history' && Boolean(token) })
  const markRead = useMutation({ mutationFn: () => api.workflow.markMessagesRead(id, token!), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['complaint-messages', id] }) })
  const withdraw = useMutation({ mutationFn: () => api.complaints.withdraw(id, token!), onSuccess: async () => { setWithdrawOpen(false); await queryClient.invalidateQueries({ queryKey: ['complaint', id] }); await queryClient.invalidateQueries({ queryKey: ['complaints'] }); await queryClient.invalidateQueries({ queryKey: ['dashboard'] }) } })

  if (detail.isPending) return <div role="status" className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">Loading complaint…</div>
  if (detail.isError) return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">This complaint could not be opened. It may have been removed from your visible scope.</p>
  const complaint = detail.data
  const isOwner = complaint.is_complainant
  const canEdit = isOwner && !complaint.is_withdrawn && complaint.status !== 'RESOLVED'
  const canWithdraw = canEdit

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><Link to="/complaints" className="text-sm font-semibold text-blue-800 underline underline-offset-4">← My complaints</Link><div className="flex flex-wrap gap-2">{canEdit && <Link to={`/complaints/${id}/edit`} className="secondary-button">Edit complaint</Link>}{canWithdraw && <button className="secondary-button border-rose-200 text-rose-800 hover:bg-rose-50" onClick={() => setWithdrawOpen(true)}>Withdraw</button>}</div></div>
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{complaint.complaint_code}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{complaint.title}</h2><p className="mt-2 text-sm text-slate-600">Submitted {new Date(complaint.created_at).toLocaleString()}</p></div><div className="flex flex-wrap gap-2">{complaint.is_withdrawn ? <WithdrawnBadge /> : <StatusBadge status={complaint.status} />}<PriorityBadge priority={complaint.current_priority} />{complaint.is_edited && <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-800">Edited</span>}</div></div>
      <dl className="mt-6 grid gap-4 border-y border-slate-100 py-5 sm:grid-cols-2"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Category</dt><dd className="mt-1 text-sm font-medium text-slate-900">{categoryLabel(complaint.selected_category)}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assigned authority</dt><dd className="mt-1 text-sm font-medium text-slate-900">{complaint.assigned_authority_name || 'Assignment pending'}</dd></div></dl>
      <div className="mt-5"><h3 className="text-sm font-semibold text-slate-800">Description</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{complaint.description}</p></div>
      {complaint.attachments.length > 0 && <div className="mt-6"><h3 className="text-sm font-semibold text-slate-800">Attached images</h3><ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{complaint.attachments.map((attachment) => <li key={attachment.id}><PrivateAttachment attachment={attachment} token={token!} /></li>)}</ul></div>}
    </article>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div role="tablist" aria-label="Complaint information" className="flex border-b border-slate-200">
        {(['details', 'messages', 'history'] as const).map((item) => <button key={item} role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`flex-1 px-3 py-3 text-sm font-semibold capitalize sm:px-5 ${tab === item ? 'border-b-2 border-blue-700 text-blue-800' : 'text-slate-500 hover:text-slate-900'}`}>{item === 'details' ? 'Details' : item === 'messages' ? 'Messages' : 'History'}{item === 'messages' && messages.data?.unread_count ? <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-800">{messages.data.unread_count} unread</span> : null}</button>)}
      </div>
      <div role="tabpanel" className="p-5 sm:p-7">
        {tab === 'details' && <p className="text-sm leading-6 text-slate-600">The complaint is recorded with its selected category and current authority. Updates and messages appear in the other tabs.</p>}
        {tab === 'messages' && <MessagePanel complaint={complaint} messages={messages.data?.items || []} unread={messages.data?.unread_count || 0} loading={messages.isPending} error={messages.isError} markRead={markRead.mutate} sendingDisabled={complaint.is_withdrawn} />}
        {tab === 'history' && <HistoryPanel items={history.data || []} loading={history.isPending} error={history.isError} />}
      </div>
    </section>

    {withdrawOpen && <div className="fixed inset-0 z-40 grid place-items-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setWithdrawOpen(false) }}><section role="alertdialog" aria-modal="true" aria-labelledby="withdraw-title" aria-describedby="withdraw-description" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 id="withdraw-title" className="text-xl font-semibold text-slate-950">Withdraw this complaint?</h2><p id="withdraw-description" className="mt-3 text-sm leading-6 text-slate-600">This action can’t be undone. The complaint will be closed and messaging will be disabled. You can submit a new complaint if you need to raise the issue again.</p>{withdraw.error && <p role="alert" className="mt-3 text-sm text-rose-800">{withdraw.error.message}</p>}<div className="mt-6 flex justify-end gap-3"><button className="secondary-button" onClick={() => setWithdrawOpen(false)} disabled={withdraw.isPending}>Cancel</button><button className="primary-button bg-rose-700 hover:bg-rose-800" onClick={async () => { try { await withdraw.mutateAsync(); navigate('/complaints') } catch { /* Global mutation feedback is shown without complaint text or credentials. */ } }} disabled={withdraw.isPending}>{withdraw.isPending ? 'Withdrawing…' : 'Withdraw complaint'}</button></div></section></div>}
  </div>
}

function PrivateAttachment({ attachment, token }: { attachment: Complaint['attachments'][number]; token: string }) {
  const [src, setSrc] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    let objectUrl = ''
    let mounted = true
    api.complaints.attachment(attachment.url, token).then((blob) => {
      objectUrl = URL.createObjectURL(blob)
      if (mounted) setSrc(objectUrl)
    }).catch(() => { if (mounted) setError(true) })
    return () => { mounted = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [attachment.url, token])
  if (error) return <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Image unavailable</p>
  if (!src) return <div className="grid h-36 place-items-center rounded-xl bg-slate-100 text-xs text-slate-500" role="status">Loading image…</div>
  return <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200"><img src={src} alt={`Complaint attachment ${attachment.file_name}`} className="h-36 w-full object-cover" /><span className="block truncate px-2 py-1 text-xs text-slate-600">{attachment.file_name}</span></a>
}

function MessagePanel({ complaint, messages, unread, loading, error, markRead, sendingDisabled }: { complaint: Complaint; messages: Message[]; unread: number; loading: boolean; error: boolean; markRead: () => void; sendingDisabled: boolean }) {
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const [content, setContent] = useState('')
  const send = useMutation({ mutationFn: () => api.workflow.sendMessage(complaint.id, content, token!), onSuccess: async () => { setContent(''); await queryClient.invalidateQueries({ queryKey: ['complaint-messages', complaint.id] }) } })
  async function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); try { await send.mutateAsync() } catch { /* API error toast does not include message contents or credentials. */ } }
  if (loading) return <p role="status" className="text-sm text-slate-600">Loading messages…</p>
  if (error) return <p role="alert" className="text-sm text-rose-800">Messages are unavailable right now.</p>
  return <div className="space-y-4">
    {unread > 0 && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3"><p className="text-sm font-semibold text-blue-900">{unread} unread message{unread === 1 ? '' : 's'}</p><button className="text-sm font-semibold text-blue-900 underline underline-offset-4" onClick={markRead}>Mark as read</button></div>}
    {messages.length === 0 ? <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">No messages yet.</p> : <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1" aria-label="Complaint conversation">{messages.map((message) => { const own = message.is_mine; return <article key={message.id} className={`max-w-[90%] rounded-2xl px-4 py-3 ${own ? 'ml-auto bg-blue-800 text-white' : 'bg-slate-100 text-slate-900'}`}><div className="flex items-baseline justify-between gap-4"><p className="text-xs font-semibold">{own ? 'You' : message.sender_name}</p><time className={`text-[11px] ${own ? 'text-blue-100' : 'text-slate-500'}`}>{new Date(message.created_at).toLocaleString()}</time></div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>{own && message.read_at && <p className="mt-2 text-right text-[11px] text-blue-100">Read</p>}</article> })}</div>}
    {sendingDisabled ? <p className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">Messaging is disabled for withdrawn complaints.</p> : <form onSubmit={submit} className="border-t border-slate-100 pt-4"><label htmlFor="message-content" className="form-label">Write a message</label><textarea id="message-content" className="form-input mt-2 min-h-24" maxLength={4000} value={content} onChange={(event) => setContent(event.target.value)} required /><div className="mt-2 flex items-center justify-between"><span className="text-xs text-slate-500">{content.length} / 4000</span><button className="primary-button" disabled={!content.trim() || send.isPending}>{send.isPending ? 'Sending…' : 'Send message'}</button></div>{send.error && <p role="alert" className="mt-2 text-sm text-rose-800">{send.error.message}</p>}</form>}
  </div>
}

function HistoryPanel({ items, loading, error }: { items: HistoryEvent[]; loading: boolean; error: boolean }) {
  if (loading) return <p role="status" className="text-sm text-slate-600">Loading history…</p>
  if (error) return <p role="alert" className="text-sm text-rose-800">Complaint history is unavailable right now.</p>
  if (!items.length) return <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">No history entries yet.</p>
  return <ol aria-label="Complaint history" className="relative space-y-5 border-l border-slate-200 pl-5">{items.map((item, index) => <li key={`${item.type}-${item.occurred_at}-${index}`} className="relative"><span aria-hidden="true" className="absolute -left-[1.57rem] top-1 h-3 w-3 rounded-full border-2 border-white bg-blue-700 ring-1 ring-blue-200" /><p className="font-semibold text-slate-900">{item.summary}</p><p className="mt-1 text-xs text-slate-500">{new Date(item.occurred_at).toLocaleString()}{item.actor_name ? ` · ${item.actor_name}` : ''}</p>{typeof item.details.note === 'string' && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{item.details.note}</p>}</li>)}</ol>
}

function categoryLabel(value: string): string { return ({ ACADEMIC: 'Academic', DEPARTMENT: 'Department', INFRASTRUCTURE: 'Infrastructure', OTHER: 'Other', STUDENT_RELATED: 'Student-related' } as Record<string, string>)[value] || value }
