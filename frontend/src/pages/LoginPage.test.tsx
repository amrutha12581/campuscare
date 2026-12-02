import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../api/client'
import { AuthProvider } from '../auth/AuthProvider'
import { ToastProvider } from '../toast/ToastProvider'
import LoginPage from './LoginPage'

afterEach(() => { cleanup(); sessionStorage.clear(); vi.restoreAllMocks() })

function renderLogin() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}><ToastProvider><MemoryRouter><AuthProvider><LoginPage /></AuthProvider></MemoryRouter></ToastProvider></QueryClientProvider>)
}

describe('login page', () => {
  it('normalizes the USN/PNO and lets the user reveal the password', async () => {
    const user = userEvent.setup()
    vi.spyOn(api.auth, 'login').mockResolvedValue({ access_token: 'test-token', token_type: 'bearer', user: { name: 'Demo Student', role: 'STUDENT', department: 'CSE', must_change_password: false } })
    renderLogin()
    const loginId = screen.getByLabelText('USN / PNO')
    await user.type(loginId, ' 1cc26is001 ')
    expect(loginId).toHaveValue(' 1CC26IS001 ')
    expect(screen.getByText('Students use USN, staff use PNO')).toBeInTheDocument()
    const password = screen.getByLabelText('Password')
    await user.type(password, 'DemoPass123')
    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'Sign in securely' }))
    await waitFor(() => expect(api.auth.login).toHaveBeenCalledWith('1CC26IS001', 'DemoPass123'))
  })

  it('surfaces a login error accessibly', async () => {
    vi.spyOn(api.auth, 'login').mockRejectedValue(new Error('Invalid login ID or password.'))
    renderLogin()
    fireEvent.change(screen.getByLabelText('USN / PNO'), { target: { value: '1CC26IS001' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in securely' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login ID or password.')
  })
})
