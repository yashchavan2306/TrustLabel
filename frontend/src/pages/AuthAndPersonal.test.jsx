import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { MOCK_DEMO_ACCOUNT, mockSignIn, resetMockAuthForTests } from '@/mocks/authFixtures'
import { resetMockUserStore, setMockHistoryForTests } from '@/mocks/userFixtures'
import { ProductAnalysisPage } from '@/pages/ProductAnalysisPage'
import { AppRoutes } from '@/routes/AppRoutes'
import { apiClient, getCurrentAccessToken } from '@/services/api'

function renderAppAt(initialPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function renderStandaloneAnalysis(barcode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/product/${barcode}/analysis`]}>
        <AuthProvider>
          <Routes>
            <Route path="/product/:barcode/analysis" element={<ProductAnalysisPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Auth, Protected Routes, and Personal Features', () => {
  beforeEach(() => {
    resetMockAuthForTests()
    resetMockUserStore()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('redirects unauthenticated users from protected routes to /login and returns after sign-in', async () => {
    const user = userEvent.setup()
    renderAppAt('/profile')

    expect(
      await screen.findByRole('heading', { name: 'Sign In' }, { timeout: 3000 }),
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Email address/i), MOCK_DEMO_ACCOUNT.email)
    await user.type(screen.getByLabelText(/^Password$/i), 'WrongPass!')
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.')

    await user.clear(screen.getByLabelText(/^Password$/i))
    await user.type(screen.getByLabelText(/^Password$/i), MOCK_DEMO_ACCOUNT.password)
    await user.click(screen.getByRole('button', { name: /^Sign In$/i }))

    expect(
      await screen.findByRole('heading', { name: /Profile, Allergies & Preferences/i }),
    ).toBeInTheDocument()
    expect(getCurrentAccessToken()).toBeTruthy()
  })

  it('attaches bearer Authorization header via Axios request interceptor when signed in', async () => {
    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })
    renderAppAt('/dashboard')

    expect(await screen.findByRole('heading', { name: 'Personal Dashboard' })).toBeInTheDocument()

    const handlers = apiClient.interceptors.request.handlers
    const activeHandler = handlers.find((h) => typeof h?.fulfilled === 'function')
    const config = activeHandler.fulfilled({ headers: {}, url: '/users/me' })
    expect(config.headers.Authorization).toBe(`Bearer ${getCurrentAccessToken()}`)
  })

  it('supports signup validation and password reset confirmation', async () => {
    const user = userEvent.setup()
    renderAppAt('/reset-password')

    expect(await screen.findByRole('heading', { name: 'Reset Password' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please enter a valid email address.',
    )

    await user.type(screen.getByLabelText(/Email address/i), 'alex@example.com')
    await user.click(screen.getByRole('button', { name: /Send Reset Link/i }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      /password reset link has been sent/i,
    )
  })

  it('manages allergies, preferences, and privacy notice on ProfilePage', async () => {
    const user = userEvent.setup()
    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    renderAppAt('/profile')

    expect(
      await screen.findByText(/Why this data is collected & how to remove it/i),
    ).toBeInTheDocument()
    expect(await screen.findByText('Gluten')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(/Select allergen to add/i), 'soybeans')
    await user.click(screen.getByRole('button', { name: /Add allergy/i }))
    expect(await screen.findByText('Soybeans')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Remove Gluten/i }))
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Remove Gluten/i })).not.toBeInTheDocument()
    })

    const clearBtn = await screen.findByRole('button', { name: /Clear all preferences/i })
    await user.click(clearBtn)
    expect(
      await screen.findByText('All dietary preferences cleared.', {}, { timeout: 3000 }),
    ).toBeInTheDocument()
  })

  it('paginates scan history and renders empty state cleanly', async () => {
    const user = userEvent.setup()
    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    const firstRender = renderAppAt('/history')
    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Next/i }))
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
    firstRender.unmount()

    setMockHistoryForTests([])
    renderAppAt('/history')
    expect(await screen.findByText('No scan history yet')).toBeInTheDocument()
  })

  it('keeps Personal Compatibility separate: sign-in prompt when logged out, distinct states when logged in', async () => {
    const { container, unmount } = renderStandaloneAnalysis('5000112637922')

    expect(
      await screen.findByRole('heading', { name: 'Assorted Spiced Bakery Biscuits' }),
    ).toBeInTheDocument()

    const personalSection = screen.getByRole('region', {
      name: 'Personal compatibility',
    })
    expect(personalSection).toHaveTextContent('Separate from general analysis')
    expect(personalSection).toHaveTextContent('Sign in to view personal compatibility')
    unmount()

    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    const authedRender = renderStandaloneAnalysis('5000112637922')
    expect(await screen.findByText('Cannot confirm')).toBeInTheDocument()

    const matchEl = authedRender.container.querySelector('[data-personal-result="match"]')
    const cannotConfirmEl = authedRender.container.querySelector(
      '[data-personal-result="cannot_confirm"]',
    )
    const noMatchEl = authedRender.container.querySelector(
      '[data-personal-result="no_match_found"]',
    )

    expect(matchEl).not.toBeNull()
    expect(cannotConfirmEl).not.toBeNull()
    expect(noMatchEl).not.toBeNull()

    expect(matchEl.className).not.toBe(cannotConfirmEl.className)
    expect(cannotConfirmEl.className).not.toBe(noMatchEl.className)
    expect(cannotConfirmEl.className).not.toMatch(/emerald|green/)
    expect(cannotConfirmEl).toHaveTextContent(/cannot confirm compatibility/i)
    expect(container).toBeTruthy()
  })
})
