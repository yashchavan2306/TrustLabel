import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { HomePage } from '@/pages/HomePage'

function LocationSpy() {
  const location = useLocation()
  return <div data-testid="location-spy">{`${location.pathname}${location.search}`}</div>
}

function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <LocationSpy />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<div>Target Route</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('HomePage (DESIGN.md Desktop, Tablet & Mobile)', () => {
  it('renders exact desktop/tablet hero, navy scan card, recent scans grid, and how it works steps', () => {
    const { container } = renderHome()

    const desktopView = container.querySelector('[data-viewport="desktop"]')
    expect(desktopView).not.toBeNull()
    expect(desktopView.className).toContain('hidden')
    expect(desktopView.className).toContain('tablet:block')

    const heroBand = desktopView.querySelector('.bg-indigo-tint')
    expect(heroBand).not.toBeNull()
    expect(heroBand.querySelector('.desktop\\:grid-cols-\\[1\\.15fr_1fr\\]')).not.toBeNull()

    expect(
      within(desktopView).getByRole('heading', { level: 1, name: 'Know what is on the label' }),
    ).toBeInTheDocument()
    expect(
      within(desktopView).getByText(
        'Scan a barcode to see the ingredients, nutrition and declared allergens, with the data source and what is missing.',
      ),
    ).toBeInTheDocument()
    expect(
      within(desktopView).getByPlaceholderText('Search a product or brand'),
    ).toBeInTheDocument()

    const scanCard = desktopView.querySelector('.bg-ink.rounded-scan-card')
    expect(scanCard).not.toBeNull()
    expect(
      within(scanCard).getByRole('heading', { level: 2, name: 'Scan a barcode' }),
    ).toBeInTheDocument()
    expect(
      within(scanCard).getByText('Use your camera, or type the number printed under the bars.'),
    ).toBeInTheDocument()
    expect(within(scanCard).getByLabelText('Barcode number')).toHaveAttribute(
      'placeholder',
      '8901234567890',
    )
    expect(within(scanCard).getByRole('button', { name: 'Open scanner' })).toBeInTheDocument()
    expect(within(scanCard).getByRole('button', { name: 'Look up' })).toBeInTheDocument()

    const recentSection = within(desktopView).getByRole('region', { name: 'Recent scans' })
    expect(within(recentSection).getByText('Masala Potato Chips')).toBeInTheDocument()
    expect(within(recentSection).getByText('Not available')).toBeInTheDocument()
    expect(within(recentSection).getByText('Partial data')).toBeInTheDocument()
    expect(within(recentSection).getByText('Complete')).toBeInTheDocument()
    expect(within(recentSection).getByText('Allergens unknown')).toBeInTheDocument()
    expect(recentSection.querySelector('.bg-thumb-amber')).not.toBeNull()
    expect(recentSection.querySelector('.bg-thumb-teal')).not.toBeNull()
    expect(recentSection.querySelector('.bg-thumb-violet')).not.toBeNull()

    const howSection = within(desktopView).getByRole('region', { name: 'How it works' })
    expect(within(howSection).getByText('Scan')).toBeInTheDocument()
    expect(within(howSection).getByText('Read the label')).toBeInTheDocument()
    expect(within(howSection).getByText('Check yours')).toBeInTheDocument()
  })

  it('renders exact mobile navy header, overlapping scan card, and single recent scans card with rows', () => {
    const { container } = renderHome()

    const mobileView = container.querySelector('[data-viewport="mobile"]')
    expect(mobileView).not.toBeNull()
    expect(mobileView.className).toContain('tablet:hidden')

    const headerBand = mobileView.querySelector('.rounded-b-band.bg-ink')
    expect(headerBand).not.toBeNull()
    expect(within(headerBand).getByText('Welcome back')).toBeInTheDocument()
    expect(
      within(headerBand).getByRole('heading', { level: 1, name: 'Check a label' }),
    ).toBeInTheDocument()
    expect(within(headerBand).getByPlaceholderText('Search a product or brand')).toBeInTheDocument()

    const mobileScanCard = mobileView.querySelector('.shadow-scan-card')
    expect(mobileScanCard).not.toBeNull()
    expect(mobileScanCard.className).toContain('-mt-[36px]')
    expect(within(mobileScanCard).getByText('Scan a barcode')).toBeInTheDocument()
    expect(within(mobileScanCard).getByText('Camera or manual entry')).toBeInTheDocument()
    expect(within(mobileScanCard).getByRole('button', { name: 'Open scanner' })).toBeInTheDocument()
    expect(
      within(mobileScanCard).getByRole('button', { name: 'Enter barcode instead' }),
    ).toBeInTheDocument()

    const recentSection = within(mobileView).getByRole('region', { name: 'Recent scans' })
    expect(recentSection.querySelectorAll('[data-slot="card"]')).toHaveLength(1)
    expect(recentSection.querySelectorAll('.border-t.border-divider')).toHaveLength(2)
  })

  it('navigates to /scan from Open scanner, validates barcode lookup, and routes search queries', async () => {
    const user = userEvent.setup()
    const { container, unmount } = renderHome()

    const desktopView = container.querySelector('[data-viewport="desktop"]')
    await user.click(within(desktopView).getByRole('button', { name: 'Look up' }))
    expect(within(desktopView).getByRole('alert')).toHaveTextContent(
      'Please enter a barcode number.',
    )

    await user.type(within(desktopView).getByLabelText('Barcode number'), '8901234567890')
    await user.click(within(desktopView).getByRole('button', { name: 'Look up' }))
    expect(screen.getByTestId('location-spy')).toHaveTextContent('/product/8901234567890')
    unmount()

    const second = renderHome()
    const secondDesktop = second.container.querySelector('[data-viewport="desktop"]')
    await user.click(within(secondDesktop).getByRole('button', { name: 'Open scanner' }))
    expect(second.getByTestId('location-spy')).toHaveTextContent('/scan')
    second.unmount()

    const third = renderHome()
    const thirdMobile = third.container.querySelector('[data-viewport="mobile"]')
    await user.click(within(thirdMobile).getByRole('button', { name: 'Enter barcode instead' }))
    expect(within(thirdMobile).getByLabelText('Barcode number')).toBeInTheDocument()
    await user.type(
      within(thirdMobile).getByPlaceholderText('Search a product or brand'),
      'oats{enter}',
    )
    expect(third.getByTestId('location-spy')).toHaveTextContent('/search?q=oats')
  })
})
