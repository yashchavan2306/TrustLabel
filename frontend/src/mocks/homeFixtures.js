/**
 * In-memory recent scan items matching DESIGN.md thumbnail tokens and status chips.
 * Product barcodes align with src/mocks/productFixtures.js.
 */
export const MOCK_RECENT_SCANS = [
  {
    barcode: '8901491101837',
    name: 'Masala Potato Chips',
    brand: null,
    statusLabel: 'Partial data',
    statusVariant: 'amber',
    thumbClass: 'bg-thumb-amber',
  },
  {
    barcode: '8901234567890',
    name: 'Whole Grain Breakfast Flakes',
    brand: 'Morning Harvest',
    statusLabel: 'Complete',
    statusVariant: 'teal',
    thumbClass: 'bg-thumb-teal',
  },
  {
    barcode: '96385074',
    name: 'Plain Heritage Crackers',
    brand: 'Village Bakery',
    statusLabel: 'Allergens unknown',
    statusVariant: 'dashed',
    thumbClass: 'bg-thumb-violet',
  },
]
