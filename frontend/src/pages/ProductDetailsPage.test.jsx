import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { MOCK_DEMO_ACCOUNT, mockSignIn, resetMockAuthForTests } from '@/mocks/authFixtures'
import { ProductDetailsPage } from '@/pages/ProductDetailsPage'

function renderReport(barcode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[`/product/${barcode}`]}>
          <Routes>
            <Route path="/product/:barcode" element={<ProductDetailsPage />} />
            <Route path="*" element={<div>Other Route</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('ProductDetailsPage (DESIGN.md Unified Report)', () => {
  beforeEach(() => {
    resetMockAuthForTests()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('renders full product header, 4 snapshot tiles, nutrition rows with expandable evidence, and Complete quality', async () => {
    const user = userEvent.setup()
    const { container } = renderReport('8901234567890')

    expect(
      await screen.findByRole('heading', { name: 'Whole Grain Breakfast Flakes' }),
    ).toBeInTheDocument()

    const headerBand = container.querySelector('[data-report-header="responsive"]')
    expect(headerBand).not.toBeNull()
    expect(within(headerBand).getByText('Open Food Facts')).toBeInTheDocument()
    expect(within(headerBand).getByText(/Updated \d+ days ago|Updated today/)).toBeInTheDocument()
    expect(within(headerBand).getByRole('link', { name: 'Add to compare' })).toHaveAttribute(
      'href',
      '/compare?barcodes=8901234567890',
    )
    expect(within(headerBand).getByRole('link', { name: 'Scan another' })).toHaveAttribute(
      'href',
      '/scan',
    )

    const snapshot = screen.getByRole('region', { name: 'Label snapshot' })
    expect(within(snapshot).getByText('1 above threshold')).toBeInTheDocument()
    expect(within(snapshot).getByText('Contains Gluten')).toBeInTheDocument()
    expect(within(snapshot).getByText('All terms matched')).toBeInTheDocument()
    expect(within(snapshot).getByText('Complete')).toBeInTheDocument()

    expect(screen.getByRole('heading', { name: 'Nutrition, per 100 g' })).toBeInTheDocument()
    expect(screen.getByText('Above threshold')).toBeInTheDocument()
    expect(screen.getAllByText('Within threshold').length).toBeGreaterThanOrEqual(2)

    const whyButton = screen.getByRole('button', { name: 'Why these appeared' })
    await user.click(whyButton)
    expect(whyButton).toHaveAttribute('aria-expanded', 'true')
    const panelId = whyButton.getAttribute('aria-controls')
    expect(document.getElementById(panelId)).toHaveTextContent('WHO / FSSAI Reference')
    expect(document.getElementById(panelId)).toHaveTextContent(
      /exceed the configured 10\.0 g reference threshold/i,
    )

    expect(screen.getByText('Not scored')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Information from label data. Not medical advice or a safety guarantee. Missing data is not zero.',
      ),
    ).toBeInTheDocument()
    expect(document.body.textContent || '').not.toMatch(
      /\b(healthy|harmful|toxic|allergen-free|good for you)\b/i,
    )
  })

  it('handles partial-data nulls, dashed unmatched ingredient chips, and missing allergens cleanly', async () => {
    renderReport('8901491101837')

    expect(await screen.findByRole('heading', { name: 'Masala Potato Chips' })).toBeInTheDocument()

    const snapshot = screen.getByRole('region', { name: 'Label snapshot' })
    expect(within(snapshot).getByText('2 above threshold')).toBeInTheDocument()
    expect(within(snapshot).getByText('Allergens unknown')).toBeInTheDocument()
    expect(within(snapshot).getByText('2 unmatched terms')).toBeInTheDocument()
    expect(within(snapshot).getByText('Partial, 8 missing')).toBeInTheDocument()

    expect(screen.getByText('Allergen information not available')).toBeInTheDocument()
    expect(screen.getAllByText('Not available').length).toBeGreaterThanOrEqual(5)
    expect(screen.getAllByText('Potatoes').length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getAllByText('Spices & Condiments (Chili, Turmeric)').length,
    ).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Partial data')).toBeInTheDocument()
  })

  it('renders stale notice with fetched date, unknown basis, and insufficient evidence on stale fixture', async () => {
    renderReport('96385074')

    expect(
      await screen.findByRole('heading', { name: 'Plain Heritage Crackers' }),
    ).toBeInTheDocument()

    expect(screen.getByText('Stale cached data')).toBeInTheDocument()
    expect(screen.getByText(/Showing cached product data/i)).toBeInTheDocument()
    expect(screen.getByText(/Last fetched:/i)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Nutrition, Basis not available' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Basis not available')).toBeInTheDocument()
    expect(screen.getByText('Limited data')).toBeInTheDocument()
    expect(screen.getByText('Insufficient evidence')).toBeInTheDocument()
  })

  it('renders all five allergen states distinctly and keeps Personal compatibility separate across auth states', async () => {
    const first = renderReport('5000112637922')
    expect(
      await screen.findByRole('heading', { name: 'Assorted Spiced Bakery Biscuits' }),
    ).toBeInTheDocument()

    expect(await screen.findByText('Contains')).toBeInTheDocument()
    expect(screen.getByText('May contain')).toBeInTheDocument()
    expect(screen.getByText('Not declared')).toBeInTheDocument()
    expect(screen.getByText('Unknown')).toBeInTheDocument()
    expect(screen.getByText('Conflicting')).toBeInTheDocument()
    for (const state of ['contains', 'may_contain', 'not_declared', 'unknown', 'conflicting']) {
      expect(first.container.querySelector(`[data-allergen-state="${state}"]`)).not.toBeNull()
    }

    const personalGuest = screen.getByRole('region', { name: 'Personal compatibility' })
    expect(within(personalGuest).getByText('Sign in to check yours')).toBeInTheDocument()
    expect(within(personalGuest).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/login',
    )
    first.unmount()

    await mockSignIn({
      email: MOCK_DEMO_ACCOUNT.email,
      password: MOCK_DEMO_ACCOUNT.password,
    })

    const authed = renderReport('5000112637922')
    expect(
      await screen.findByRole('heading', { name: 'Assorted Spiced Bakery Biscuits' }),
    ).toBeInTheDocument()

    const personalAuthed = screen.getByRole('region', { name: 'Personal compatibility' })
    expect(within(personalAuthed).getByText('Match found')).toBeInTheDocument()
    expect(authed.container.querySelector('[data-personal-result="match"]')).not.toBeNull()
    expect(authed.container.querySelector('[data-personal-result="cannot_confirm"]')).not.toBeNull()
    expect(authed.container.querySelector('[data-personal-result="no_match_found"]')).not.toBeNull()
    expect(
      within(personalAuthed).getByRole('link', { name: 'Update my allergies' }),
    ).toHaveAttribute('href', '/profile')
    authed.unmount()

    renderReport('8901491101837')
    expect(await screen.findByRole('heading', { name: 'Masala Potato Chips' })).toBeInTheDocument()
    const cannotConfirmSection = screen.getByRole('region', { name: 'Personal compatibility' })
    expect(
      await within(cannotConfirmSection).findByRole('heading', { name: 'Cannot confirm' }),
    ).toBeInTheDocument()
    expect(
      within(cannotConfirmSection).getByRole('link', { name: 'Update my allergies' }),
    ).toHaveAttribute('href', '/profile')
  })

  it('renders invalid_barcode, product_not_found, and source_unavailable error states explicitly', async () => {
    const invalid = renderReport('abc123')
    expect(await screen.findByText('Invalid Barcode')).toBeInTheDocument()
    invalid.unmount()

    const notFound = renderReport('036000291452')
    expect(await screen.findByRole('heading', { name: 'Product Not Found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Submit Missing Product/i })).toHaveAttribute(
      'href',
      '/submit?barcode=036000291452',
    )
    notFound.unmount()

    renderReport('10012345678902')
    expect(
      await screen.findByText(
        /Unable to Retrieve Product \(source_unavailable\)/i,
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry lookup/i })).toBeInTheDocument()
  })
})
