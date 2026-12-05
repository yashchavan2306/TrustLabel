import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/context/AuthContext'
import { resetMockAuthForTests } from '@/mocks/authFixtures'
import { ProductAnalysisPage } from '@/pages/ProductAnalysisPage'

function renderAnalysisRoute(barcode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[`/product/${barcode}/analysis`]}>
          <Routes>
            <Route path="/product/:barcode/analysis" element={<ProductAnalysisPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('ProductAnalysisPage', () => {
  beforeEach(() => {
    resetMockAuthForTests()
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('renders partial-data fixture with Not available nulls, unmatched terms, and plain-language missing fields', async () => {
    renderAnalysisRoute('8901491101837')

    expect(
      await screen.findByRole('heading', { name: 'Masala Potato Chips' }),
    ).toBeInTheDocument()

    expect(screen.getByText('Partial label fields')).toBeInTheDocument()
    expect(screen.getByText('Brand name')).toBeInTheDocument()
    expect(screen.getByText('Product front photo')).toBeInTheDocument()
    expect(screen.getByText('Total sugars amount')).toBeInTheDocument()
    expect(
      screen.getByText('Declared allergens and trace statements'),
    ).toBeInTheDocument()

    expect(screen.getByText('67%')).toBeInTheDocument()
    expect(screen.getByText('Potatoes')).toBeInTheDocument()
    expect(
      screen.getByText('Spices & Condiments (Chili, Turmeric)'),
    ).toBeInTheDocument()

    expect(
      await screen.findByRole('region', { name: /Plain-language explanation/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/may be imperfect/i)).toBeInTheDocument()

    const notAvailableEntries = screen.getAllByText('Not available')
    expect(notAvailableEntries.length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Ultra-processed indicators')).toBeInTheDocument()
  })

  it('renders all five allergen states with distinct visual containers and Why this appeared panels', async () => {
    const user = userEvent.setup()
    const { container } = renderAnalysisRoute('5000112637922')

    expect(
      await screen.findByRole('heading', { name: 'Assorted Spiced Bakery Biscuits' }),
    ).toBeInTheDocument()

    const expectedStates = [
      'contains',
      'may_contain',
      'not_declared',
      'unknown',
      'conflicting',
    ]

    const renderedStyles = new Set()
    for (const state of expectedStates) {
      const card = container.querySelector(`[data-allergen-state="${state}"]`)
      expect(card).not.toBeNull()
      renderedStyles.add(card.className)
    }
    expect(renderedStyles.size).toBe(5)

    expect(screen.getByText('Contains')).toBeInTheDocument()
    expect(screen.getByText('May contain')).toBeInTheDocument()
    expect(screen.getByText('Not declared')).toBeInTheDocument()
    expect(screen.getByText('Unknown')).toBeInTheDocument()
    expect(screen.getByText('Conflicting')).toBeInTheDocument()

    const triggers = screen.getAllByRole('button', { name: /Why this appeared/i })
    expect(triggers.length).toBeGreaterThanOrEqual(8)

    await user.click(triggers[0])
    expect(triggers[0]).toHaveAttribute('aria-expanded', 'true')
    const panelId = triggers[0].getAttribute('aria-controls')
    const disclosedPanel = document.getElementById(panelId)
    expect(disclosedPanel).not.toBeNull()
    expect(disclosedPanel).toHaveTextContent('Value')
    expect(disclosedPanel).toHaveTextContent('Threshold')
    expect(disclosedPanel).toHaveTextContent('WHO / FSSAI Reference')
    expect(disclosedPanel).toHaveTextContent('Rule version')
    expect(disclosedPanel).toHaveTextContent('Evidence')
  })

  it('shows not_scored honestly, insufficient evidence, persistent limitations notice, and no health verdict words', async () => {
    renderAnalysisRoute('96385074')

    expect(
      await screen.findByRole('heading', { name: 'Plain Heritage Crackers' }),
    ).toBeInTheDocument()

    expect(screen.getByText('Not scored')).toBeInTheDocument()
    expect(screen.getByText('Numeric score')).toBeInTheDocument()
    expect(screen.getAllByText('Insufficient evidence').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Limited label fields')).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(
      /not medical advice/i,
    )
    expect(
      screen.queryByRole('region', { name: /Plain-language explanation/i }),
    ).not.toBeInTheDocument()

    const mainText = document.body.textContent || ''
    expect(mainText).not.toMatch(/\b(healthy|harmful)\b/i)
  })

  it('renders product_not_found state with link to /submit', async () => {
    renderAnalysisRoute('036000291452')

    expect(
      await screen.findByText('Product Analysis Not Found'),
    ).toBeInTheDocument()
    const submitLink = screen.getByRole('link', { name: /Submit Missing Product/i })
    expect(submitLink).toHaveAttribute('href', '/submit?barcode=036000291452')
  })
})
