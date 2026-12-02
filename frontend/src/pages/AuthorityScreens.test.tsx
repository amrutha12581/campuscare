import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { api, Complaint } from '../api/client'
import { AuthProvider } from '../auth/AuthProvider'
import { NotificationsBell } from '../components/NotificationsBell'
import { ToastProvider } from '../toast/ToastProvider'
import AuthorityInboxPage from './AuthorityInboxPage'
import AuthorityComplaintDetailPage from './AuthorityComplaintDetailPage'
import ProctorStudentsPage from './ProctorStudentsPage'

afterEach(() => { cleanup(); sessionStorage.clear(); vi.restoreAllMocks() })
const issue = (id: number, priority: Complaint['current_priority']): Complaint => ({
  id, complaint_code: `CC-2026-${id}`, title: `Issue ${id}`, description: 'A complaint long enough to review safely.', selected_category: 'DEPARTMENT', complainant_role: 'STUDENT', status: 'PENDING', current_priority: priority,
  is_withdrawn: false, withdrawn_at: null, is_edited: id === 1, assigned_authority_name: 'Demo HOD', version: 1, created_at: `2026-12-0${id}T10:00:00Z`, attachments: [], access_level: 'HANDLE', is_complainant: false,
  ai_status: 'COMPLETED', ai_category: 'DEPARTMENT', seriousness: 3, mismatch_flag: false, ai_priority: 'MEDIUM', initial_priority: 'MEDIUM', unread_message_count: id === 1 ? 2 : 0, is_escalated: false,
})
function mount(path: string, role: 'PROCTOR' | 'HOD' | 'PRINCIPAL' = 'HOD', page: ReactNode = <AuthorityInboxPage />) {
  sessionStorage.setItem('campuscare.access_token', 'authority-test-token')
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Authority', role, department: role === 'PRINCIPAL' ? null : 'CSE', must_change_password: false })
  return render(<QueryClientProvider client={qc}><ToastProvider><MemoryRouter initialEntries={[path]}><AuthProvider><Routes><Route path="/complaints" element={page} /><Route path="/complaints/:complaintId" element={<AuthorityComplaintDetailPage />} /><Route path="/students" element={<ProctorStudentsPage />} /></Routes></AuthProvider></MemoryRouter></ToastProvider></QueryClientProvider>)
}

describe('authority screens', () => {
  it('sorts the inbox by priority and shows unread/edited markers', async () => {
    vi.spyOn(api.complaints, 'list').mockResolvedValue({ items: [issue(1, 'LOW'), issue(2, 'CRITICAL')], total: 2, page: 1, page_size: 100 })
    mount('/complaints')
    const urgent = await screen.findByText('Issue 2')
    const low = screen.getByText('Issue 1')
    expect(urgent.compareDocumentPosition(low) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('2 unread messages')).toBeInTheDocument()
    expect(screen.getByText('Edited')).toBeInTheDocument()
  })

  it('shows AI insights and handler controls only for the current authority', async () => {
    vi.spyOn(api.complaints, 'detail').mockResolvedValue(issue(5, 'HIGH'))
    mount('/complaints/5', 'HOD', <AuthorityComplaintDetailPage />)
    expect(await screen.findByRole('region', { name: 'AI insights' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Escalate to Principal' })).toBeInTheDocument()
    expect(screen.getByLabelText('Reason')).toBeInTheDocument()
  })

  it('makes a former authority read-only', async () => {
    vi.spyOn(api.complaints, 'detail').mockResolvedValue({ ...issue(6, 'MEDIUM'), access_level: 'READ' })
    mount('/complaints/6', 'HOD', <AuthorityComplaintDetailPage />)
    expect(await screen.findByText(/no longer assigned to you/)).toBeInTheDocument()
    expect(screen.queryByLabelText('Status')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Escalate to/ })).not.toBeInTheDocument()
  })

  it('states complaints are kept before confirming student removal', async () => {
    vi.spyOn(api.proctor, 'students').mockResolvedValue([{ usn: '1CC26IS001', name: 'Demo Student' }])
    const remove = vi.spyOn(api.proctor, 'removeStudent').mockResolvedValue()
    mount('/students', 'PROCTOR', <ProctorStudentsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Remove assignment' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent("complaints and history will be kept")
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(remove).not.toHaveBeenCalled()
  })

  it('shows notification unread count and dropdown entries', async () => {
    vi.spyOn(api.workflow, 'notifications').mockResolvedValue({ unread_count: 1, items: [{ id: 2, complaint_id: 5, notification_type: 'NEW_MESSAGE', message: 'A new message was added.', created_at: '2026-12-02T10:00:00Z', read_at: null }] })
    mount('/complaints', 'HOD', <NotificationsBell />)
    await userEvent.click(await screen.findByRole('button', { name: /Notifications, 1 unread/ }))
    expect(await screen.findByText('A new message was added.')).toBeInTheDocument()
  })
})
