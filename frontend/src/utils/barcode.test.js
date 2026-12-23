import { describe, expect, it } from 'vitest'
import { validateBarcode } from '@/utils/barcode'

describe('validateBarcode', () => {
  it('accepts valid 8, 12, 13, and 14 digit barcodes and trims surrounding spaces', () => {
    expect(validateBarcode('96385074')).toEqual({
      valid: true,
      barcode: '96385074',
      error: null,
    })
    expect(validateBarcode('036000291452')).toEqual({
      valid: true,
      barcode: '036000291452',
      error: null,
    })
    expect(validateBarcode('  8901234567890  ')).toEqual({
      valid: true,
      barcode: '8901234567890',
      error: null,
    })
    expect(validateBarcode('10012345678902')).toEqual({
      valid: true,
      barcode: '10012345678902',
      error: null,
    })
  })

  it('rejects empty inputs cleanly', () => {
    expect(validateBarcode('')).toEqual({
      valid: false,
      barcode: '',
      error: 'Please enter a barcode number.',
    })
    expect(validateBarcode('   ')).toEqual({
      valid: false,
      barcode: '',
      error: 'Please enter a barcode number.',
    })
    expect(validateBarcode(null)).toEqual({
      valid: false,
      barcode: '',
      error: 'Please enter a barcode number.',
    })
  })

  it('rejects letters and non-digit characters', () => {
    expect(validateBarcode('890abc4567890')).toEqual({
      valid: false,
      barcode: '890abc4567890',
      error: 'Barcode must contain digits only (0-9).',
    })
    expect(validateBarcode('8901-2345-6789')).toEqual({
      valid: false,
      barcode: '8901-2345-6789',
      error: 'Barcode must contain digits only (0-9).',
    })
  })

  it('rejects wrong barcode lengths', () => {
    for (const bad of ['1234567', '123456789', '12345678901', '123456789012345']) {
      expect(validateBarcode(bad)).toEqual({
        valid: false,
        barcode: bad,
        error: 'Barcode must be 8, 12, 13, or 14 digits.',
      })
    }
  })
})
