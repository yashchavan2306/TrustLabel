import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Droplet, Info, ScanLine } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Chip } from '@/components/ui/chip'
import { Field } from '@/components/ui/field'
import { IconBox } from '@/components/ui/icon-box'
import { Row } from '@/components/ui/row'
import { Skeleton } from '@/components/ui/skeleton'
import { StatusNotice } from '@/components/ui/status-notice'
import { Tile } from '@/components/ui/tile'

describe('UI Primitive Components (DESIGN.md)', () => {
  it('renders Button variants, anchor href, disabled, and loading states cleanly', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    const { rerender } = render(
      <Button variant="primary" size="lg" onClick={onClick}>
        Open scanner
      </Button>,
    )

    const primaryBtn = screen.getByRole('button', { name: 'Open scanner' })
    expect(primaryBtn).toHaveAttribute('data-variant', 'primary')
    expect(primaryBtn.className).toContain('bg-saffron')
    expect(primaryBtn.className).toContain('min-h-[52px]')

    await user.click(primaryBtn)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(
      <Button variant="secondary" disabled onClick={onClick}>
        Look up
      </Button>,
    )
    const disabledBtn = screen.getByRole('button', { name: 'Look up' })
    expect(disabledBtn).toBeDisabled()
    expect(disabledBtn).toHaveAttribute('data-variant', 'secondary')
    await user.click(disabledBtn)
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(
      <Button variant="onDark" loading>
        Saving
      </Button>,
    )
    const loadingBtn = screen.getByRole('button', { name: 'Saving' })
    expect(loadingBtn).toBeDisabled()
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true')
    expect(loadingBtn).toHaveAttribute('data-variant', 'onDark')

    rerender(
      <Button variant="link" href="/scanner">
        Enter barcode instead
      </Button>,
    )
    const linkBtn = screen.getByRole('link', { name: 'Enter barcode instead' })
    expect(linkBtn).toHaveAttribute('href', '/scanner')
    expect(linkBtn).toHaveAttribute('data-variant', 'link')
  })

  it('renders all Chip variants with optional leading icon', () => {
    const { container } = render(
      <div>
        <Chip variant="amber" icon={Info}>
          Above threshold
        </Chip>
        <Chip variant="teal">Within threshold</Chip>
        <Chip variant="coral">Contains</Chip>
        <Chip variant="slate">Not declared</Chip>
        <Chip variant="violet">Conflicting</Chip>
        <Chip variant="dashed">Unknown</Chip>
        <Chip variant="ink">Open Food Facts</Chip>
      </div>,
    )

    expect(screen.getByText('Above threshold')).toBeInTheDocument()
    expect(container.querySelector('[data-variant="dashed"]').className).toContain('border-dashed')
    expect(container.querySelector('[data-variant="coral"]').className).toContain(
      'bg-chip-coral-bg',
    )
    expect(container.querySelector('[data-variant="ink"]').className).toContain('bg-chip-ink-bg')
  })

  it('renders Card default and personal variants cleanly', () => {
    render(
      <div>
        <Card variant="default">Default content</Card>
        <Card variant="personal">Personal content</Card>
      </div>,
    )

    const defaultCard = screen.getByText('Default content')
    const personalCard = screen.getByText('Personal content')
    expect(defaultCard).toHaveAttribute('data-variant', 'default')
    expect(personalCard).toHaveAttribute('data-variant', 'personal')
    expect(personalCard.className).toContain('bg-indigo-wash')
    expect(personalCard.className).toContain('border-dashed')
  })

  it('renders Tile with IconBox, label, and value', () => {
    render(<Tile variant="amber" icon={Droplet} label="Nutrition" value="2 above threshold" />)

    const tile = screen.getByText('Nutrition').closest('[data-slot="tile"]')
    expect(tile).toHaveAttribute('data-variant', 'amber')
    expect(screen.getByText('2 above threshold')).toBeInTheDocument()
    expect(tile.querySelector('[data-slot="icon-box"]')).toHaveAttribute('data-variant', 'amber')
  })

  it('renders Row with top divider toggle and Chip on the right', () => {
    const { container } = render(
      <div>
        <Row label="Sugars" chipLabel="Above threshold" chipVariant="amber" showDivider={false} />
        <Row label="Sodium" chipLabel="Within threshold" chipVariant="teal" />
      </div>,
    )

    const rows = container.querySelectorAll('[data-slot="row"]')
    expect(rows[0]).toHaveAttribute('data-divider', 'false')
    expect(rows[0].className).not.toContain('border-t')
    expect(rows[1]).toHaveAttribute('data-divider', 'true')
    expect(rows[1].className).toContain('border-t')
  })

  it('renders Field with accessible label, disabled state, and ARIA error wiring', () => {
    const { rerender } = render(
      <Field label="Barcode number" placeholder="8901234567890" disabled />,
    )

    const input = screen.getByLabelText('Barcode number')
    expect(input).toBeDisabled()
    expect(input).not.toHaveAttribute('aria-invalid')

    rerender(
      <Field
        label="Barcode number"
        defaultValue="123"
        error="Barcode length must be 8, 12, 13, or 14 digits."
      />,
    )
    const erroredInput = screen.getByLabelText('Barcode number')
    expect(erroredInput).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Barcode length must be 8, 12, 13, or 14 digits.',
    )
  })

  it('renders IconBox, Skeleton, and StatusNotice variants cleanly', () => {
    const { container } = render(
      <div>
        <IconBox variant="scan" size="md" icon={ScanLine} />
        <Skeleton variant="card" />
        <StatusNotice
          variant="amber"
          title="Stale record"
          description="Showing cached product record."
        />
      </div>,
    )

    expect(container.querySelector('[data-slot="icon-box"]')).toHaveAttribute(
      'data-variant',
      'scan',
    )
    expect(container.querySelector('[data-slot="skeleton"]')).toHaveAttribute(
      'data-variant',
      'card',
    )
    expect(screen.getByRole('status')).toHaveTextContent('Stale record')
  })
})
