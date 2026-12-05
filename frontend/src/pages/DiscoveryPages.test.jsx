import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlternativesPage } from '@/pages/AlternativesPage'
import { ComparePage } from '@/pages/ComparePage'
import { SearchPage } from '@/pages/SearchPage'

function renderWithQuery(ui, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="*" element={ui} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Search, Compare, and Alternatives pages', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCKS', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('debounces SearchPage queries, supports pagination, and renders empty state', async () => {
    const user = userEvent.setup()
    renderWithQuery(<SearchPage />, '/search')

    const input = screen.getByLabelText(/Search product name, brand, or barcode/i)
    await user.type(input, 'flakes')

    expect(
      await screen.findByText('Whole Grain Breakfast Flakes', {}, { timeout: 2000 }),
    ).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Next/i }))
    expect(await screen.findByText('Page 2 of 2')).toBeInTheDocument()
    expect(screen.getByText('Classic Bran Flakes')).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, 'zzzzunknownproduct')
    expect(
      await screen.findByText('No matching products found', {}, { timeout: 2000 }),
    ).toBeInTheDocument()
  })

  it('renders ComparePage table with unified basis, Not available cells, differences, allergens, and ingredients', async () => {
    const user = userEvent.setup()
    const { container } = renderWithQuery(<ComparePage />, '/compare')

    await user.click(
      screen.getByRole('button', { name: /Comparable cereals \(with missing nutrients\)/i }),
    )

    expect(await screen.findByText('Nutrition Comparison')).toBeInTheDocument()
    expect(container.querySelector('table')).not.toBeNull()
    expect(screen.getAllByText('Not available').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText(/Key Label Differences/i)).toBeInTheDocument()
    expect(
      screen.getByText(/6\.0 g higher sugars per 100g than Crunchy Multigrain Flakes\./i),
    ).toBeInTheDocument()
    expect(screen.getByText(/Allergen Findings \(Per Product\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Allergen information not available/i)).toBeInTheDocument()
    expect(screen.getByText(/Ingredient Findings Summary/i)).toBeInTheDocument()
    expect(screen.getByText(/Ancient grain crisp mix/i)).toBeInTheDocument()

    const bodyText = document.body.textContent || ''
    expect(bodyText).not.toMatch(/\b(best|winner)\b/i)
  })

  it('shows comparable=false reason on ComparePage and does NOT render a table', async () => {
    const user = userEvent.setup()
    const { container } = renderWithQuery(<ComparePage />, '/compare')

    await user.click(
      screen.getByRole('button', { name: /Incompatible basis \(100g vs 100ml\)/i }),
    )

    expect(await screen.findByText('Products Not Comparable')).toBeInTheDocument()
    expect(
      screen.getByText(/incompatible measurement bases \(100g vs 100ml\)/i),
    ).toBeInTheDocument()
    expect(container.querySelector('table')).toBeNull()
  })

  it('renders AlternativesPage items with reasons, empty state, and no winner/best labels', async () => {
    const user = userEvent.setup()
    renderWithQuery(<AlternativesPage />, '/alternatives')

    await user.click(
      screen.getByRole('button', { name: /Whole Grain Breakfast Flakes/i }),
    )

    expect(await screen.findByText('Organic Oat Flakes')).toBeInTheDocument()
    expect(
      screen.getByText(/Lower sugars \(4\.5 g vs 14\.0 g per 100 g\)/i),
    ).toBeInTheDocument()
    expect(document.body.textContent || '').not.toMatch(/\b(best|winner)\b/i)

    await user.click(
      screen.getByRole('button', { name: /No alternatives fixture \(96385074\)/i }),
    )
    expect(
      await screen.findByText('No comparable alternatives found'),
    ).toBeInTheDocument()
  })
})
