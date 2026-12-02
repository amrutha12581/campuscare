import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { api, Complaint } from '../api/client'
import { AuthProvider } from '../auth/AuthProvider'
import { ToastProvider } from '../toast/ToastProvider'
import NewComplaintPage from './NewComplaintPage'
import EditComplaintPage from './EditComplaintPage'
import ComplaintDetailPage from './ComplaintDetailPage'

afterEach(() => { cleanup(); sessionStorage.clear(); vi.restoreAllMocks() })

const complaint: Complaint = {
  id: 44, complaint_code: 'CC-2026-0044', title: 'Water leak in lab', description: 'There is a leak near the main lab entrance.',
  selected_category: 'INFRASTRUCTURE', complainant_role: 'STUDENT', status: 'IN_PROGRESS', current_priority: 'MEDIUM', is_withdrawn: false,
  withdrawn_at: null, is_edited: false, assigned_authority_name: 'Demo HOD', version: 2, created_at: '2026-12-01T10:00:00Z',
  attachments: [], access_level: 'READ', is_complainant: true,
}

function renderFlow(path: string) {
  sessionStorage.setItem('campuscare.access_token', 'flow-token')
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}><ToastProvider><MemoryRouter initialEntries={[path]}><AuthProvider><Routes>
    <Route path="/complaints/new" element={<NewComplaintPage />} />
    <Route path="/complaints/:complaintId/edit" element={<EditComplaintPage />} />
    <Route path="/complaints/:complaintId" element={<ComplaintDetailPage />} />
  </Routes></AuthProvider></MemoryRouter></ToastProvider></QueryClientProvider>)
}

describe('student and staff complaint screens', () => {
  it('validates the new complaint title and description before sending', async () => {
    vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Student', role: 'STUDENT', department: 'CSE', must_change_password: false })
    const submit = vi.spyOn(api.complaints, 'submit')
    renderFlow('/complaints/new')
    await screen.findByRole('heading', { name: 'Tell us what happened' })
    await userEvent.click(screen.getByRole('button', { name: 'Submit complaint' }))
    expect(await screen.findByText('Title must be between 5 and 150 characters.')).toBeInTheDocument()
    expect(screen.getByText('Description must be between 20 and 4000 characters.')).toBeInTheDocument()
    expect(submit).not.toHaveBeenCalled()
  })

  it('locks category editing after a complaint is In Progress', async () => {
    vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Student', role: 'STUDENT', department: 'CSE', must_change_password: false })
    vi.spyOn(api.complaints, 'detail').mockResolvedValue(complaint)
    renderFlow('/complaints/44/edit')
    const category = await screen.findByLabelText('Category')
    expect(category).toBeDisabled()
    expect(screen.getByText(/Category is locked after the complaint moves to In Progress/)).toBeInTheDocument()
  })

  it('explains withdrawal cannot be undone and lets the user cancel', async () => {
    vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Student', role: 'STUDENT', department: 'CSE', must_change_password: false })
    vi.spyOn(api.complaints, 'detail').mockResolvedValue({ ...complaint, status: 'PENDING' })
    const withdraw = vi.spyOn(api.complaints, 'withdraw')
    renderFlow('/complaints/44')
    await userEvent.click(await screen.findByRole('button', { name: 'Withdraw' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(/This action can.t be undone/)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(withdraw).not.toHaveBeenCalled()
  })
})
