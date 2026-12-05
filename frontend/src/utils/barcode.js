const VALID_LENGTHS = new Set([8, 12, 13, 14])

/**
 * Compute GS1 Modulo-10 check digit for leading payload digits.
 * @param {string} payloadDigits
 * @returns {number}
 */
export function computeGs1CheckDigit(payloadDigits) {
  let total = 0
  for (let i = payloadDigits.length - 1, pos = 0; i >= 0; i -= 1, pos += 1) {
    const weight = pos % 2 === 0 ? 3 : 1
    total += Number(payloadDigits[i]) * weight
  }
  return (10 - (total % 10)) % 10
}

/**
 * Validate barcode digits, length (EAN-8, UPC-A, EAN-13, GTIN-14), and check digit.
 * Backend remains the final authority.
 *
 * @param {string} raw
 * @returns {{ valid: boolean, barcode: string, error: string | null }}
 */
export function validateBarcodeClient(raw) {
  const barcode = (raw ?? '').trim()
  if (!barcode) {
    return { valid: false, barcode, error: 'Please enter a barcode number.' }
  }
  if (!/^\d+$/.test(barcode)) {
    return { valid: false, barcode, error: 'Barcode must contain digits only (0-9).' }
  }
  if (!VALID_LENGTHS.has(barcode.length)) {
    return {
      valid: false,
      barcode,
      error: 'Barcode must be 8 (EAN-8), 12 (UPC-A), 13 (EAN-13), or 14 (GTIN-14) digits.',
    }
  }
  const expected = computeGs1CheckDigit(barcode.slice(0, -1))
  const actual = Number(barcode.slice(-1))
  if (actual !== expected) {
    return {
      valid: false,
      barcode,
      error: 'Barcode check digit is invalid. Double-check the printed digits.',
    }
  }
  return { valid: true, barcode, error: null }
}
