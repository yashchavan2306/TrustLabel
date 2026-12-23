import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { resetMockAuthForTests } from '@/mocks/authFixtures'
import { ProductAnalysisPage } from '@/pages/ProductAnalysisPage'
import { AppRoutes } from '@/routes/AppRoutes'
import * as productService from '@/services/productService'
import { apiClient } from '@/services/api'

function renderFullApp(initialPath) {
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

describe('Task F8 Comprehensive Scenario & Accessibility Coverage', () => {
  const originalMediaDevices = navigator.mediaDevices
  const originalInnerWidth = window.innerWidth

  beforeEach(() => {
    resetMockAuthForTests()
    vi.restoreAllMocks()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: originalMediaDevices,
    })
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    })
  })

  it('handles partial data safely on ProductDetailsPage without converting nulls to 0', async () => {
    renderFullApp('/product/8901491101837')

    expect(await screen.findByRole('heading', { name: 'Masala Potato Chips' })).toBeInTheDocument()
    expect(screen.getAllByText('Allergen information not available').length).toBeGreaterThanOrEqual(
      1,
    )
    expect(screen.getAllByText('Not available').length).toBeGreaterThanOrEqual(5)
    expect(screen.getAllByText('525.8 kcal').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByRole('region', { name: /Key nutrient snapshot/i })).toBeInTheDocument()
    expect(screen.getByText(/Matched Additives & Functional Roles/i)).toBeInTheDocument()
  })

  it('renders stale product freshness warning and poor quality details cleanly', async () => {
    renderFullApp('/product/96385074')

    expect(
      await screen.findByRole('heading', { name: 'Plain Heritage Crackers' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Stale cached record')).toBeInTheDocument()
    expect(screen.getByText(/Showing cached product data/i)).toBeInTheDocument()
    expect(screen.getAllByText('Measurement basis not available').length).toBeGreaterThanOrEqual(1)
  })

  it('handles API down gracefully on HomePage, ProductDetailsPage, and optional explanation failure', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue({
      status: null,
      error: { code: 'network_error', message: 'Unable to reach the backend service.' },
    })

    const homeRender = renderFullApp('/')
    expect(await screen.findByText(/Backend unreachable/i)).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Refresh backend health status/i }),
    ).toBeInTheDocument()
    homeRender.unmount()

    const detailsErrorRender = renderFullApp('/product/10012345678902')
    expect(
      await screen.findByText(
        /Unable to Retrieve Product \(source_unavailable\)/i,
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry lookup/i })).toBeInTheDocument()
    detailsErrorRender.unmount()

    vi.spyOn(productService, 'getProductExplanationByBarcode').mockRejectedValue(
      new Error('Explanation service offline'),
    )
    renderStandaloneAnalysis('8901234567890')
    expect(
      await screen.findByRole('heading', { name: 'Whole Grain Breakfast Flakes' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Nutrition Findings')).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: /Plain-language explanation/i }),
    ).not.toBeInTheDocument()
  })

  it('handles camera permission denied and manual fallback on /scan', async () => {
    const user = userEvent.setup()
    const deniedErr = new Error('Permission denied')
    deniedErr.name = 'NotAllowedError'

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      writable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(deniedErr) },
    })

    renderFullApp('/scan')
    expect(await screen.findByText('Camera permission denied')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Enter product barcode/i), '8901234567890')
    await user.click(screen.getByRole('button', { name: /Look up product/i }))

    expect(
      await screen.findByRole('heading', { name: 'Whole Grain Breakfast Flakes' }),
    ).toBeInTheDocument()
  })

  it('redirects not-logged-in users from /dashboard and keeps Personal Compatibility gated on analysis', async () => {
    const protectedRender = renderFullApp('/dashboard')
    expect(
      await screen.findByRole('heading', { name: 'Sign In' }, { timeout: 3000 }),
    ).toBeInTheDocument()
    protectedRender.unmount()

    renderStandaloneAnalysis('8901234567890')
    expect(
      await screen.findByRole('heading', { name: 'Whole Grain Breakfast Flakes' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Sign in to view personal compatibility/i)).toBeInTheDocument()
  })

  it('compares products with missing nutrient/allergen fields rendering Not available cells safely', async () => {
    renderFullApp('/compare?barcodes=8901234567890,8901491101837')

    expect(await screen.findByText('Nutrition Comparison')).toBeInTheDocument()
    expect(screen.getAllByText('Not available').length).toBeGreaterThanOrEqual(4)
    expect(screen.getByText('Allergen information not available')).toBeInTheDocument()
    expect(screen.getAllByText('Masala Potato Chips').length).toBeGreaterThanOrEqual(1)
  })

  it('renders accessible skip link, responsive shell navigation, and attribution links', async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 375,
    })

    renderFullApp('/')

    const skipLink = screen.getByRole('link', { name: /Skip to main content/i })
    expect(skipLink).toHaveAttribute('href', '#main-content')

    const mainEl = document.getElementById('main-content')
    expect(mainEl).not.toBeNull()
    expect(mainEl.className).toContain('min-w-0')

    const mobileNav = screen.getByRole('navigation', { name: 'Mobile navigation' })
    expect(mobileNav).toHaveTextContent('Home')
    expect(mobileNav).toHaveTextContent('Compare')
    expect(mobileNav).toHaveTextContent('Profile')

    expect(screen.getByRole('link', { name: 'Open Database License (ODbL)' })).toHaveAttribute(
      'href',
      'https://opendatacommons.org/licenses/odbl/1-0/',
    )
    expect(screen.getByRole('link', { name: 'Database Contents License (DbCL)' })).toHaveAttribute(
      'href',
      'https://opendatacommons.org/licenses/dbcl/1-0/',
    )
    expect(screen.getByRole('link', { name: 'CC BY-SA 3.0' })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/3.0/',
    )
    expect(screen.getByRole('link', { name: 'Open Food Facts Terms of Use' })).toHaveAttribute(
      'href',
      'https://world.openfoodfacts.org/terms-of-use',
    )
  })
})
