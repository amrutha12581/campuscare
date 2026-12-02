export type Role = 'STUDENT' | 'STAFF' | 'PROCTOR' | 'HOD' | 'PRINCIPAL'

export type AuthUser = {
  name: string
  role: Role
  department: string | null
  must_change_password: boolean
}

export type LoginResponse = {
  access_token: string
  token_type: 'bearer'
  user: AuthUser
}

export type ComplaintStatus = 'PENDING' | 'IN_PROGRESS' | 'RESOLVED'
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type Category = 'ACADEMIC' | 'DEPARTMENT' | 'INFRASTRUCTURE' | 'OTHER' | 'STUDENT_RELATED'

export type Attachment = { id: number; file_name: string; file_type: string; url: string }

export type Complaint = {
  id: number
  complaint_code: string
  title: string
  description: string
  selected_category: Category
  complainant_role: 'STUDENT' | 'STAFF'
  status: ComplaintStatus
  current_priority: Priority
  is_withdrawn: boolean
  withdrawn_at: string | null
  is_edited: boolean
  assigned_authority_name: string | null
  version: number
  created_at: string
  attachments: Attachment[]
  access_level?: 'NONE' | 'READ' | 'HANDLE'
  is_complainant: boolean
  ai_status?: 'PENDING' | 'COMPLETED' | 'FAILED'
  ai_category?: Category | null
  seriousness?: number | null
  mismatch_flag?: boolean | null
  ai_priority?: Priority
  initial_priority?: Priority
  priority_override_reason?: string | null
  priority_is_overridden?: boolean
  unread_message_count?: number
  is_escalated?: boolean
}

export type ComplaintList = { items: Complaint[]; total: number; page: number; page_size: number }
export type DashboardSummary = {
  total: number
  by_status: Record<ComplaintStatus, number>
  by_priority: Record<Priority, number>
  by_category?: Partial<Record<Category, number>>
}
export type ComplaintFilters = { search?: string; status?: ComplaintStatus | ''; priority?: Priority | ''; category?: Category | ''; withdrawn?: 'active' | 'withdrawn' | ''; page?: number; page_size?: number }
export type Message = { id: number; complaint_id: number; is_mine: boolean; sender_name: string; content: string; created_at: string; read_at: string | null }
export type MessageList = { items: Message[]; unread_count: number }
export type HistoryEvent = { type: string; summary: string; occurred_at: string; actor_name: string | null; details: Record<string, unknown> }
export type ComplaintRevision = { old_title: string; old_description: string; old_category: Category; changes_json: Record<string, unknown>; edited_at: string }
export type Notification = { id: number; complaint_id: number | null; notification_type: string; message: string; created_at: string; read_at: string | null }
export type NotificationList = { items: Notification[]; unread_count: number }

const apiBaseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

function storedToken(): string | null {
  try {
    return sessionStorage.getItem('campuscare.access_token')
  } catch {
    return null
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) sessionStorage.setItem('campuscare.access_token', token)
    else sessionStorage.removeItem('campuscare.access_token')
  } catch {
    // The in-memory token remains usable when browser storage is unavailable.
  }
}

export const SESSION_EXPIRED_EVENT = 'campuscare:session-expired'

export function clearSessionFromApi(): void {
  setStoredToken(null)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

export async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const activeToken = token === undefined ? storedToken() : token
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (activeToken) headers.set('Authorization', `Bearer ${activeToken}`)

  let response: Response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('Campus Care could not reach the server. Check that the backend is running.', 0)
  }
  if (!response.ok) {
    if (response.status === 401) clearSessionFromApi()
    const body: unknown = await response.json().catch(() => null)
    const detail = typeof body === 'object' && body !== null && 'detail' in body ? body.detail : null
    const message = typeof detail === 'string' ? detail : 'The request could not be completed. Please try again.'
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

function routeUrl(path: string): string {
  return path.startsWith('/api/') ? path : `${apiBaseUrl}${path}`
}

export async function requestBlob(path: string, token: string): Promise<Blob> {
  const response = await fetch(routeUrl(path), { headers: { Authorization: `Bearer ${token}` } })
  if (response.status === 401) clearSessionFromApi()
  if (!response.ok) throw new ApiError('The attachment could not be loaded.', response.status)
  return response.blob()
}

function complaintQuery(filters: ComplaintFilters = {}): string {
  const params = new URLSearchParams()
  if (filters.search?.trim()) params.set('search', filters.search.trim())
  if (filters.status) params.set('status', filters.status)
  if (filters.priority) params.set('priority', filters.priority)
  if (filters.category) params.set('category', filters.category)
  if (filters.withdrawn) params.set('withdrawn', filters.withdrawn === 'withdrawn' ? 'true' : 'false')
  params.set('page', String(filters.page || 1))
  params.set('page_size', String(filters.page_size || 20))
  return `/complaints?${params.toString()}`
}

export const api = {
  auth: {
    login: (loginId: string, password: string) => request<LoginResponse>('/auth/login', {
      method: 'POST', body: JSON.stringify({ login_id: loginId, password }),
    }, null),
    me: (token: string) => request<AuthUser>('/auth/me', {}, token),
    changePassword: (currentPassword: string, newPassword: string, token: string) => request<{ message: string }>('/auth/change-password', {
      method: 'POST', body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    }, token),
  },
  complaints: {
    list: (token: string, filters: ComplaintFilters = {}) => request<ComplaintList>(complaintQuery(filters), {}, token),
    detail: (id: number, token: string) => request<Complaint>(`/complaints/${id}`, {}, token),
    submit: (body: FormData, token: string) => request<Complaint>('/complaints', { method: 'POST', body }, token),
    edit: (id: number, body: FormData, token: string) => request<Complaint>(`/complaints/${id}`, { method: 'PATCH', body }, token),
    withdraw: (id: number, token: string) => request<Complaint>(`/complaints/${id}/withdraw`, { method: 'POST', body: JSON.stringify({}) }, token),
    attachment: (url: string, token: string) => requestBlob(url, token),
    revisions: (id: number, token: string) => request<ComplaintRevision[]>(`/complaints/${id}/revisions`, {}, token),
    setStatus: (id: number, status: ComplaintStatus, note: string, token: string) => request<{ id: number; status: ComplaintStatus; resolved_at: string | null }>(`/complaints/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) }, token),
    setPriority: (id: number, priority: Priority, reason: string, token: string) => request<Complaint>(`/complaints/${id}/priority`, { method: 'PATCH', body: JSON.stringify({ priority, reason }) }, token),
    escalate: (id: number, reason: string, token: string) => request<{ id: number; assigned_authority_id: number }>(`/complaints/${id}/escalate`, { method: 'POST', body: JSON.stringify({ reason }) }, token),
  },
  students: {
    lookup: (usn: string, token: string) => request<{ usn: string; name: string }>(`/users/students/lookup?usn=${encodeURIComponent(usn)}`, {}, token),
  },
  workflow: {
    messages: (id: number, token: string) => request<MessageList>(`/complaints/${id}/messages`, {}, token),
    sendMessage: (id: number, content: string, token: string) => request<Message>(`/complaints/${id}/messages`, { method: 'POST', body: JSON.stringify({ content }) }, token),
    markMessagesRead: (id: number, token: string) => request<{ marked_read: number }>(`/complaints/${id}/messages/read`, { method: 'PATCH' }, token),
    history: (id: number, token: string) => request<HistoryEvent[]>(`/complaints/${id}/history`, {}, token),
    notifications: (token: string) => request<NotificationList>('/notifications?limit=50', {}, token),
    markNotificationRead: (id: number, token: string) => request<Notification>(`/notifications/${id}/read`, { method: 'PATCH' }, token),
    unreadMessages: (token: string) => request<{ unread_count: number }>('/messages/unread-count', {}, token),
  },
  proctor: {
    students: (token: string, search = '') => request<{ usn: string; name: string }[]>(`/proctor/students${search ? `?q=${encodeURIComponent(search)}` : ''}`, {}, token),
    searchStudents: (token: string, query: string) => request<{ usn: string; name: string; already_assigned: boolean }[]>(`/proctor/students/search?q=${encodeURIComponent(query)}`, {}, token),
    addStudent: (token: string, usn: string) => request<{ usn: string; name: string }>('/proctor/students', { method: 'POST', body: JSON.stringify({ usn }) }, token),
    removeStudent: (token: string, usn: string) => request<void>(`/proctor/students/${encodeURIComponent(usn)}`, { method: 'DELETE' }, token),
  },
  dashboard: {
    summary: (token: string) => request<DashboardSummary>('/dashboard/summary', {}, token),
  },
}
