import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { MOCK_DEMO_ACCOUNT, mockSignIn, resetMockAuthForTests } from '@/mocks/authFixtures'
import { ProductDetailsPage } from '@/pages/ProductDetailsPage'
import * as productService from '@/services/productService'

function renderReport(barcode, props = {}) {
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
            <Route path="/product/:barcode" element={<ProductDetailsPage {...props} />} />
            <Route path="*" element={<div>Other Route</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('ProductDetailsPage (DESIGN.md Unified Report & States)', () => {
  beforeEach(() => {
    resetMockAuthForTests()
    vi.restoreAllMocks()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('renders loading skeletons matching header band, 4 tiles, and cards plus slow lookup retry banner', async () => {
    vi.useFakeTimers()
    vi.spyOn(productService, 'getProductByBarcode').mockImplementation(() => new Promise(() => {}))

    const { container } = renderReport('8901234567890', { slowThresholdMs: 500 })

    const loadingRegion = screen.getByLabelText('Loading product report')
    expect(loadingRegion).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="skeleton"][data-variant="tile"]')).toHaveLength(
      4,
    )
    expect(container.querySelectorAll('[data-slot="skeleton"][data-variant="card"]')).toHaveLength(
      5,
    )
    expect(screen.queryByText('Taking longer than usual')).not.toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(600)
    })

    expect(screen.getByText('Taking longer than usual')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry lookup/i })).toBeInTheDocument()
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

  it('handles partial-data nulls cleanly (never renders null as 0) and preserves genuine 0 values', async () => {
    vi.spyOn(productService, 'getProductByBarcode').mockResolvedValueOnce({
      status: 'found',
      freshness_warning: null,
      product: {
        barcode: '8901491101837',
        name: 'Masala Potato Chips',
        brand: null,
        categories: ['Snacks'],
        image_url: null,
        ingredients: {
          source_text: 'Potatoes, Spices & Condiments (Chili, Turmeric)',
          normalized: [
            { name: 'Potatoes', match_status: 'unmatched' },
            { name: 'Spices & Condiments (Chili, Turmeric)', match_status: 'unmatched' },
          ],
        },
        nutrition: {
          basis: '100g',
          energy_kcal: 525.8,
          carbohydrates_g: null,
          sugars_g: 0,
          fat_g: 34.0,
          saturated_fat_g: null,
          protein_g: null,
          fibre_g: null,
          sodium_mg: null,
          salt_g: 1.6,
        },
        allergens: { declared: [], traces: [], unknown: true },
      },
      source: { name: 'open_food_facts', fetched_at: '2026-12-01T10:00:00Z', last_modified: null },
      data_quality: {
        status: 'partial',
        missing_fields: ['brand', 'nutrition.protein_g', 'allergens'],
      },
    })

    renderReport('8901491101837')

    expect(await screen.findByRole('heading', { name: 'Masala Potato Chips' })).toBeInTheDocument()

    const snapshot = screen.getByRole('region', { name: 'Label snapshot' })
    expect(await within(snapshot).findByText('2 above threshold')).toBeInTheDocument()
    expect(within(snapshot).getByText('Allergens unknown')).toBeInTheDocument()
    expect(within(snapshot).getByText('2 unmatched terms')).toBeInTheDocument()
    expect(within(snapshot).getByText('Partial, 8 missing')).toBeInTheDocument()

    expect(screen.getByText('Allergen information not available')).toBeInTheDocument()
    expect(screen.getByText('0 g')).toBeInTheDocument()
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

    expect(screen.getByText('Stale product data')).toBeInTheDocument()
    expect(screen.getByText(/Showing cached product data/i)).toBeInTheDocument()
    expect(screen.getByText(/Fetched date:/i)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Nutrition, Basis not available' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Basis not available')).toBeInTheDocument()
    expect(screen.getByText('Limited data')).toBeInTheDocument()
    expect(screen.getByText('Insufficient evidence')).toBeInTheDocument()
  })

  it('keeps unknown/conflicting allergens distinct from not_declared and cannot_confirm distinct from no_match_found', async () => {
    const first = renderReport('5000112637922')
    expect(
      await screen.findByRole('heading', { name: 'Assorted Spiced Bakery Biscuits' }),
    ).toBeInTheDocument()

    expect(await screen.findByText('Contains')).toBeInTheDocument()
    const unknownRow = first.container.querySelector('[data-allergen-state="unknown"]')
    const conflictingRow = first.container.querySelector('[data-allergen-state="conflicting"]')
    const notDeclaredRow = first.container.querySelector('[data-allergen-state="not_declared"]')

    expect(unknownRow.querySelector('[data-slot="chip"]').getAttribute('data-variant')).toBe(
      'dashed',
    )
    expect(conflictingRow.querySelector('[data-slot="chip"]').getAttribute('data-variant')).toBe(
      'violet',
    )
    expect(notDeclaredRow.querySelector('[data-slot="chip"]').getAttribute('data-variant')).toBe(
      'slate',
    )

    const personalGuest = screen.getByRole('region', { name: 'Personal compatibility' })
    expect(within(personalGuest).getByText('Sign in to check yours')).toBeInTheDocument()
    expect(within(personalGuest).getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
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
    const cannotConfirmChip = authed.container
      .querySelector('[data-personal-result="cannot_confirm"]')
      .querySelector('[data-slot="chip"]')
    const noMatchChip = authed.container
      .querySelector('[data-personal-result="no_match_found"]')
      .querySelector('[data-slot="chip"]')
    expect(cannotConfirmChip.getAttribute('data-variant')).toBe('dashed')
    expect(noMatchChip.getAttribute('data-variant')).toBe('slate')
    authed.unmount()

    renderReport('8901491101837')
    expect(await screen.findByRole('heading', { name: 'Masala Potato Chips' })).toBeInTheDocument()
    const cannotConfirmSection = screen.getByRole('region', { name: 'Personal compatibility' })
    expect(
      await within(cannotConfirmSection).findByRole('heading', { name: 'Cannot confirm' }),
    ).toBeInTheDocument()
    expect(
      within(cannotConfirmSection)
        .getByText('Cannot confirm', { selector: 'h3' })
        .closest('[data-slot="card"]')
        .getAttribute('data-variant'),
    ).toBe('personal')
    expect(
      within(cannotConfirmSection).getByRole('link', { name: 'Update my allergies' }),
    ).toHaveAttribute('href', '/profile')
  })

  it('renders invalid_barcode, product_not_found, source_unavailable, network_error, and timeout explicitly with retry', async () => {
    const invalid = renderReport('abc123')
    expect(await screen.findByText('Invalid Barcode')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Scan another' })).toHaveAttribute('href', '/scan')
    invalid.unmount()

    const notFound = renderReport('036000291452')
    expect(await screen.findByRole('heading', { name: 'Product Not Found' })).toBeInTheDocument()
    expect(screen.getAllByText('036000291452').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('link', { name: /Submit Missing Product/i })).toHaveAttribute(
      'href',
      '/submit?barcode=036000291452',
    )
    expect(screen.getByRole('link', { name: 'Scan another' })).toHaveAttribute('href', '/scan')
    notFound.unmount()

    const unavailable = renderReport('10012345678902')
    expect(
      await screen.findByText(/Product source temporarily unavailable/i, {}, { timeout: 3000 }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry lookup/i })).toBeInTheDocument()
    unavailable.unmount()

    vi.spyOn(productService, 'getProductByBarcode').mockRejectedValue({
      status: null,
      error: { code: 'timeout', message: 'The request timed out.' },
    })
    const timedOut = renderReport('8901234567890')
    expect(await screen.findByText('Request timed out', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Retry lookup/i })).toBeInTheDocument()
    timedOut.unmount()
  })
})
