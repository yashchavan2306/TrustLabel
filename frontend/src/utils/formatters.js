/**
 * Pure formatting helpers enforcing the non-negotiable null display rules:
 * Any null/undefined value renders "Not available" — never 0, blank, "None", or "N/A".
 */

export const NOT_AVAILABLE_TEXT = 'Not available'

/**
 * Format a nullable numeric or string value. Preserves valid numeric 0.
 * @param {number | string | null | undefined} value
 * @param {string} [unit]
 * @returns {string}
 */
export function formatNullableValue(value, unit = '') {
  if (value === null || value === undefined || value === '') {
    return NOT_AVAILABLE_TEXT
  }
  return unit ? `${value} ${unit}` : String(value)
}

/**
 * Format a nutrition measurement basis cleanly.
 * @param {'100g' | '100ml' | 'serving' | null | undefined} basis
 * @returns {string}
 */
export function formatNutritionBasis(basis) {
  if (basis === '100g') return 'per 100 g'
  if (basis === '100ml') return 'per 100 ml'
  if (basis === 'serving') return 'per serving'
  return 'Measurement basis not available'
}

/**
 * Format an ISO-8601 timestamp for display, or "Not available" when null.
 * @param {string | null | undefined} isoString
 * @returns {string}
 */
export function formatTimestamp(isoString) {
  if (!isoString) return NOT_AVAILABLE_TEXT
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return NOT_AVAILABLE_TEXT
  return parsed.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

/**
 * Strip taxonomy prefixes like "en:gluten" -> "Gluten".
 * @param {string} tag
 * @returns {string}
 */
export function formatTagLabel(tag) {
  if (!tag) return NOT_AVAILABLE_TEXT
  const stripped = String(tag).replace(/^[a-z]{2}:/i, '').replace(/-/g, ' ').trim()
  if (!stripped) return NOT_AVAILABLE_TEXT
  return stripped.charAt(0).toUpperCase() + stripped.slice(1)
}
