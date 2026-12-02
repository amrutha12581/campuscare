import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../api/client'
import App from '../App'
import { ToastProvider } from '../toast/ToastProvider'

afterEach(() => { cleanup(); sessionStorage.clear(); vi.restoreAllMocks() })

function renderApp(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}><ToastProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></ToastProvider></QueryClientProvider>)
}

describe('protected routes', () => {
  it('sends an unauthenticated visitor to sign in', async () => {
    sessionStorage.clear()
    renderApp('/complaints')
    expect(await screen.findByRole('heading', { name: 'Sign in to continue' })).toBeInTheDocument()
  })

  it('sends first-login accounts to the forced password-change page', async () => {
    sessionStorage.setItem('campuscare.access_token', 'first-login-token')
    vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Staff', role: 'STAFF', department: 'CSE', must_change_password: true })
    renderApp('/complaints')
    expect(await screen.findByRole('heading', { name: 'Set a new password' })).toBeInTheDocument()
    await waitFor(() => expect(api.auth.me).toHaveBeenCalledWith('first-login-token'))
  })

  it('blocks a role from a page outside its role guard', async () => {
    sessionStorage.setItem('campuscare.access_token', 'staff-token')
    vi.spyOn(api.auth, 'me').mockResolvedValue({ name: 'Demo Staff', role: 'STAFF', department: 'CSE', must_change_password: false })
    renderApp('/students')
    expect(await screen.findByRole('alert')).toHaveTextContent('This page is not available for your role')
    expect(screen.getByRole('navigation', { name: 'STAFF navigation' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'My students' })).not.toBeInTheDocument()
  })
})
