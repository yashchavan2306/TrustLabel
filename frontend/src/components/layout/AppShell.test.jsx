import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import axios from 'axios'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { MOCK_DEMO_ACCOUNT, mockSignIn, resetMockAuthForTests } from '@/mocks/authFixtures'
import { AppRoutes } from '@/routes/AppRoutes'
import { apiClient, normalizeApiError } from '@/services/api'

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location-probe">{location.pathname}</div>
}

function renderShellAt(initialPath) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <LocationProbe />
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Responsive App Shell, Router, Footer Status & API Client', () => {
  beforeEach(() => {
    resetMockAuthForTests()
    vi.restoreAllMocks()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('renders the top bar (>=641px), bottom tab bar (<=640px), and tab-bar clearance padding', () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        status: 'ok',
        app_env: 'test',
        version: '0.1.0',
        databases: { mongodb: 'ok', postgres: 'ok' },
      },
    })

    const { container } = renderShellAt('/compare')

    const header = container.querySelector('header')
    expect(header).not.toBeNull()
    expect(header.className).toContain('hidden')
    expect(header.className).toContain('tablet:block')

    const topNav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(topNav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/app')
    const compareTopLink = within(topNav).getByRole('link', { name: 'Compare' })
    expect(compareTopLink).toHaveAttribute('href', '/compare')
    expect(compareTopLink.className).toContain('text-indigo')
    expect(compareTopLink.className).toContain('font-semibold')
    expect(within(topNav).getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      '/history',
    )
    expect(within(topNav).getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/profile',
    )
    expect(within(header).getByRole('link', { name: /Food Intelligence/i })).toHaveAttribute(
      'href',
      '/',
    )
    expect(within(header).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )

    const mobileNav = screen.getByRole('navigation', { name: 'Mobile navigation' })
    expect(mobileNav.className).toContain('tablet:hidden')
    expect(mobileNav.className).toContain('h-tab-bar')

    const mobileCompareTab = within(mobileNav).getByRole('link', { name: 'Compare' })
    expect(mobileCompareTab.className).toContain('text-indigo')
    expect(mobileCompareTab.querySelector('.bg-indigo-tint')).not.toBeNull()

    expect(within(mobileNav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/app')
    expect(within(mobileNav).getByRole('link', { name: 'Profile' })).toHaveAttribute(
      'href',
      '/profile',
    )

    const shellRoot = header.parentElement
    expect(shellRoot.className).toContain('pb-tab-bar')
    expect(shellRoot.className).toContain('tablet:pb-0')
  })

  it('shows the exact limitations notice and non-blocking health chip across loading, ok, and unreachable states', async () => {
    let resolveHealth
    vi.spyOn(apiClient, 'get').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveHealth = resolve
        }),
    )

    const first = renderShellAt('/compare')
    const footer = first.container.querySelector('footer')
    expect(footer).not.toBeNull()
    expect(footer).toHaveTextContent(
      'Information from label data. Not medical advice or a safety guarantee. Missing data is not zero.',
    )
    expect(within(footer).getByText('Service: loading')).toBeInTheDocument()

    resolveHealth({
      data: {
        status: 'ok',
        app_env: 'test',
        version: '0.1.0',
        databases: { mongodb: 'ok', postgres: 'ok' },
      },
    })
    expect(await within(footer).findByText('Service: ok')).toBeInTheDocument()
    first.unmount()

    vi.spyOn(apiClient, 'get').mockRejectedValue({
      status: null,
      error: { code: 'network_error', message: 'Backend down' },
    })

    const second = renderShellAt('/compare')
    const secondFooter = second.container.querySelector('footer')
    expect(await within(secondFooter).findByText('Service: unreachable')).toBeInTheDocument()
    expect(second.getByRole('heading', { name: /Compare Products/i })).toBeInTheDocument()
  })

  it('supports /scan, redirects /product/:barcode/analysis to /product/:barcode, protects user routes, and renders NotFound', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        status: 'ok',
        app_env: 'test',
        version: '0.1.0',
        databases: { mongodb: 'ok', postgres: 'ok' },
      },
    })

    const scanRender = renderShellAt('/scan')
    expect(await screen.findByRole('heading', { name: 'Barcode Scanner' })).toBeInTheDocument()
    scanRender.unmount()

    const redirectRender = renderShellAt('/product/8901234567890/analysis')
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/product/8901234567890')
    })
    expect(
      await screen.findByRole('heading', { name: 'Whole Grain Breakfast Flakes' }),
    ).toBeInTheDocument()
    redirectRender.unmount()

    const notFoundRender = renderShellAt('/unknown/route/test')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/')
    notFoundRender.unmount()

    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })
    const submitRender = renderShellAt('/submit')
    expect(await screen.findByRole('heading', { name: /Submit Missing Product/i })).toBeVisible()
    submitRender.unmount()
  })

  it('normalizes contract errors and network failures into { error: { code, message } }', async () => {
    const contractError = new axios.AxiosError(
      'Not Found',
      'ERR_BAD_REQUEST',
      {},
      {},
      {
        status: 404,
        data: {
          error: {
            code: 'product_not_found',
            message: 'Product missing from catalog.',
            details: { barcode: '036000291452' },
          },
        },
      },
    )
    expect(normalizeApiError(contractError)).toEqual({
      status: 404,
      error: {
        code: 'product_not_found',
        message: 'Product missing from catalog.',
        details: { barcode: '036000291452' },
      },
    })

    const networkError = new axios.AxiosError('Network Error', 'ERR_NETWORK')
    expect(normalizeApiError(networkError)).toEqual({
      status: null,
      error: {
        code: 'network_error',
        message: 'Unable to reach the backend service.',
        details: null,
      },
    })

    const timeoutError = new axios.AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED')
    expect(normalizeApiError(timeoutError)).toEqual({
      status: null,
      error: {
        code: 'timeout',
        message: 'The request timed out. Check your connection and try again.',
        details: null,
      },
    })

    const responseInterceptor = apiClient.interceptors.response.handlers.find(
      (h) => typeof h?.rejected === 'function',
    )
    await expect(responseInterceptor.rejected(contractError)).rejects.toEqual({
      status: 404,
      error: {
        code: 'product_not_found',
        message: 'Product missing from catalog.',
        details: { barcode: '036000291452' },
      },
    })
  })
})
