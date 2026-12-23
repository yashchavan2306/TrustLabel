import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { TokenSheet } from '@/pages/TokenSheet'
import {
  CHIP_TOKEN_PAIRS,
  CORE_COLOR_TOKENS,
  RADIUS_TOKENS,
  THUMBNAIL_TOKENS,
  TILE_TOKEN_GROUPS,
  TYPE_SIZE_TOKENS,
} from '@/styles/tokenMetadata'

describe('TokenSheet (/dev/tokens)', () => {
  it('renders every DESIGN.md colour swatch, chip pair, tile, thumbnail, type scale, and radius token', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dev/tokens']}>
        <Routes>
          <Route path="/dev/tokens" element={<TokenSheet />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: /Design System Tokens/i })).toBeInTheDocument()

    for (const token of [...CORE_COLOR_TOKENS, ...THUMBNAIL_TOKENS]) {
      expect(container.querySelector(`[data-token-swatch="${token.name}"]`)).not.toBeNull()
    }
    for (const chip of CHIP_TOKEN_PAIRS) {
      expect(container.querySelector(`[data-chip-token="${chip.name}"]`)).not.toBeNull()
    }
    for (const tile of TILE_TOKEN_GROUPS) {
      expect(container.querySelector(`[data-tile-token="${tile.name}"]`)).not.toBeNull()
    }
    for (const typeToken of TYPE_SIZE_TOKENS) {
      expect(container.querySelector(`[data-type-token="${typeToken.name}"]`)).not.toBeNull()
    }
    for (const radiusToken of RADIUS_TOKENS) {
      expect(container.querySelector(`[data-radius-token="${radiusToken.name}"]`)).not.toBeNull()
    }

    expect(screen.getByRole('button', { name: 'Primary 48px' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Secondary 44px' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'On dark outline' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByLabelText('Search a product or brand')).toBeInTheDocument()
  })
})
