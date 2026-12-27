import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { SITE } from '@/config/site'
import { LandingPage } from '@/pages/LandingPage'

function renderLanding() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('LandingPage (Hero and How it works)', () => {
  it('renders the Hero copy, CTAs, facts, and aria-hidden phone mockup with mobile caption', () => {
    const { container } = renderLanding()

    expect(document.title).toBe(`Home | ${SITE.name}`)

    const heroSection = screen.getByRole('region', { name: 'Understand every label.' })
    expect(heroSection.className).toContain('bg-ink')
    expect(within(heroSection).getByText('Open data, clear findings')).toBeInTheDocument()
    expect(
      within(heroSection).getByRole('heading', { level: 1, name: 'Understand every label.' }),
    ).toBeInTheDocument()
    expect(
      within(heroSection).getByText(
        'Scan a barcode or search a product to see the ingredients, nutrition and declared allergens, with the data source and everything that is missing.',
      ),
    ).toBeInTheDocument()

    expect(within(heroSection).getByRole('link', { name: 'Open the app' })).toHaveAttribute(
      'href',
      '/app',
    )
    expect(within(heroSection).getByRole('link', { name: 'How we rate' })).toHaveAttribute(
      'href',
      '/rating',
    )

    expect(within(heroSection).getByText('Open data source')).toBeInTheDocument()
    expect(within(heroSection).getByText('Findings from published rules')).toBeInTheDocument()
    expect(within(heroSection).getByText('Missing data shown, never hidden')).toBeInTheDocument()

    const phoneMockup = screen.getByTestId('hero-phone-mockup')
    expect(phoneMockup).toHaveAttribute('aria-hidden', 'true')
    expect(phoneMockup).toHaveTextContent('Sample masala oats')
    expect(phoneMockup).toHaveTextContent('Sugars 12 g')
    expect(phoneMockup).toHaveTextContent('Above threshold')
    expect(phoneMockup).toHaveTextContent('Soy')
    expect(phoneMockup).toHaveTextContent('Unknown')
    expect(phoneMockup.querySelectorAll('[data-slot="tile"]')).toHaveLength(4)
    expect(container.querySelectorAll('img')).toHaveLength(0)

    expect(within(heroSection).getByText('Sample data for illustration')).toBeInTheDocument()
  })

  it('renders the How it works section with three cards and exact step copy', () => {
    renderLanding()

    const howSection = screen.getByRole('region', { name: 'How it works' })
    expect(howSection.className).toContain('bg-page')
    expect(
      within(howSection).getByRole('heading', { level: 2, name: 'How it works' }),
    ).toBeInTheDocument()
    expect(
      within(howSection).getByText('Three steps from barcode to a clear picture.'),
    ).toBeInTheDocument()

    expect(howSection.querySelectorAll('[data-slot="card"]')).toHaveLength(3)
    expect(
      within(howSection).getByRole('heading', { level: 3, name: 'Scan or search' }),
    ).toBeInTheDocument()
    expect(
      within(howSection).getByRole('heading', { level: 3, name: 'Read the label snapshot' }),
    ).toBeInTheDocument()
    expect(
      within(howSection).getByRole('heading', { level: 3, name: 'Check it against your needs' }),
    ).toBeInTheDocument()

    expect(
      within(howSection).getByText(
        'Point your camera at the barcode or type the number. No account needed.',
      ),
    ).toBeInTheDocument()
    expect(
      within(howSection).getByText(
        'See nutrition, allergens, ingredients and data completeness at a glance, then open the details and the reasons behind each finding.',
      ),
    ).toBeInTheDocument()
    expect(
      within(howSection).getByText(
        'Add your allergies and preferences for a separate personal check. When we cannot confirm something, we say so.',
      ),
    ).toBeInTheDocument()
  })
})
