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
  const stripped = String(tag)
    .replace(/^[a-z]{2}:/i, '')
    .replace(/-/g, ' ')
    .trim()
  if (!stripped) return NOT_AVAILABLE_TEXT
  return stripped.charAt(0).toUpperCase() + stripped.slice(1)
}

const PLAIN_LANGUAGE_FIELD_LABELS = {
  name: 'Product name',
  brand: 'Brand name',
  image_url: 'Product front photo',
  categories: 'Product categories',
  ingredients_text: 'Ingredients list text from label',
  'ingredients.source_text': 'Ingredients list text from label',
  allergens: 'Declared allergens and trace statements',
  'nutrition.basis': 'Nutrition measurement basis (e.g. per 100 g or 100 ml)',
  'nutrition.energy_kcal': 'Energy (kcal)',
  'nutrition.carbohydrates_g': 'Carbohydrates amount',
  'nutrition.sugars_g': 'Total sugars amount',
  'nutrition.fat_g': 'Total fat amount',
  'nutrition.saturated_fat_g': 'Saturated fat amount',
  'nutrition.protein_g': 'Protein amount',
  'nutrition.fibre_g': 'Dietary fibre amount',
  'nutrition.sodium_mg': 'Sodium amount',
  'nutrition.salt_g': 'Salt amount',
}

/**
 * Translate raw contract missing_fields keys into plain-language descriptions.
 * @param {string} fieldKey
 * @returns {string}
 */
export function formatMissingFieldPlainLanguage(fieldKey) {
  if (!fieldKey) return NOT_AVAILABLE_TEXT
  if (PLAIN_LANGUAGE_FIELD_LABELS[fieldKey]) {
    return PLAIN_LANGUAGE_FIELD_LABELS[fieldKey]
  }
  const normalized = String(fieldKey)
    .replace(/^nutrition\./, 'Nutrition: ')
    .replace(/^ingredients\./, 'Ingredients: ')
    .replace(/[._]/g, ' ')
    .trim()
  return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}
