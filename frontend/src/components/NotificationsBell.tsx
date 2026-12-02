import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, Notification } from '../api/client'
import { useAuth } from '../auth/AuthProvider'

export function NotificationsBell() {
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const notifications = useQuery({ queryKey: ['notifications'], queryFn: () => api.workflow.notifications(token!), enabled: Boolean(token), refetchInterval: 30000 })
  const markRead = useMutation({ mutationFn: (id: number) => api.workflow.markNotificationRead(id, token!), onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }) })
  const unreadCount = notifications.data?.unread_count || 0

  return <div className="relative">
    <button type="button" className="secondary-button relative px-3" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={open} aria-controls="notification-menu" onClick={() => setOpen((value) => !value)}>
      <span aria-hidden="true">♢</span><span className="ml-2 hidden sm:inline">Notifications</span>{unreadCount > 0 && <span className="ml-2 inline-flex min-w-6 items-center justify-center rounded-full bg-rose-700 px-1.5 py-0.5 text-xs font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </button>
    {open && <section id="notification-menu" aria-label="Notifications" className="absolute right-0 top-12 z-50 w-[min(23rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><h2 className="font-semibold text-slate-950">Notifications</h2><span className="text-xs font-semibold text-slate-500">{unreadCount} unread</span></div>
      {notifications.isPending ? <p role="status" className="p-5 text-sm text-slate-600">Loading notifications…</p> : notifications.isError ? <p role="alert" className="p-5 text-sm text-rose-800">Notifications are unavailable.</p> : notifications.data.items.length === 0 ? <p className="p-5 text-sm text-slate-600">You have no notifications.</p> : <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">{notifications.data.items.map((item) => <li key={item.id}><NotificationItem item={item} onRead={() => { if (!item.read_at) markRead.mutate(item.id) }} close={() => setOpen(false)} /></li>)}</ul>}
    </section>}
  </div>
}

function NotificationItem({ item, onRead, close }: { item: Notification; onRead: () => void; close: () => void }) {
  const content = <><span className="block text-sm text-slate-800">{item.message}</span><time className="mt-1 block text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</time></>
  return <div className={`px-4 py-3 ${item.read_at ? 'bg-white' : 'bg-blue-50/70'}`}>{item.complaint_id ? <Link to={`/complaints/${item.complaint_id}`} onClick={() => { onRead(); close() }} className="block rounded focus-visible:outline-blue-600">{content}</Link> : <button type="button" onClick={onRead} className="block w-full text-left">{content}</button>}{!item.read_at && <span className="mt-2 block text-[11px] font-bold uppercase tracking-wide text-blue-800">Unread</span>}</div>
}
