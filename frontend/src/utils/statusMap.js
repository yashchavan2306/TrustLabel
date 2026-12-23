import { AlertCircle, AlertOctagon, HelpCircle, Minus, TriangleAlert } from 'lucide-react'
import { NOT_AVAILABLE_TEXT, formatTagLabel } from '@/utils/formatters'

const SOURCE_LABELS = {
  open_food_facts: 'Open Food Facts',
  community_submission: 'Community Submission',
}

export const NUTRITION_FINDING_STATUS_MAP = {
  above_threshold: { variant: 'amber', label: 'Above threshold' },
  within_threshold: { variant: 'teal', label: 'Within threshold' },
  not_available: { variant: 'slate', label: 'Not available' },
}

export const ALLERGEN_STATE_MAP = {
  contains: { variant: 'coral', label: 'Contains', icon: TriangleAlert },
  may_contain: { variant: 'amber', label: 'May contain', icon: AlertCircle },
  not_declared: { variant: 'slate', label: 'Not declared', icon: Minus },
  unknown: { variant: 'dashed', label: 'Unknown', icon: HelpCircle },
  conflicting: { variant: 'violet', label: 'Conflicting', icon: AlertOctagon },
}

export const PERSONAL_RESULT_MAP = {
  match: { variant: 'coral', label: 'Match', icon: TriangleAlert },
  cannot_confirm: { variant: 'dashed', label: 'Cannot confirm', icon: HelpCircle },
  no_match_found: { variant: 'slate', label: 'No match found in available data', icon: Minus },
}

export const DATA_QUALITY_MAP = {
  complete: { variant: 'teal', label: 'Complete' },
  partial: { variant: 'amber', label: 'Partial data' },
  poor: { variant: 'slate', label: 'Limited data' },
}

export const PROCESSING_LABELS = {
  unprocessed_or_minimally_processed: 'Minimally processed',
  processed_culinary_ingredients: 'Processed culinary ingredients',
  processed: 'Processed',
  ultra_processed: 'Ultra-processed',
  insufficient_evidence: 'Insufficient evidence',
}

/**
 * Map a backend nutrition finding status strictly using DESIGN.md section 8.
 * @param {string | null | undefined} status
 */
export function mapNutritionFindingStatus(status) {
  return NUTRITION_FINDING_STATUS_MAP[status] || NUTRITION_FINDING_STATUS_MAP.not_available
}

/**
 * Map a backend allergen state strictly using DESIGN.md section 8.
 * @param {string | null | undefined} state
 */
export function mapAllergenState(state) {
  return ALLERGEN_STATE_MAP[state] || ALLERGEN_STATE_MAP.unknown
}

/**
 * Map a backend personalization item result strictly using DESIGN.md section 8.
 * @param {string | null | undefined} result
 */
export function mapPersonalResult(result) {
  return PERSONAL_RESULT_MAP[result] || PERSONAL_RESULT_MAP.cannot_confirm
}

/**
 * Map a backend data quality status strictly using DESIGN.md section 8.
 * @param {string | null | undefined} status
 */
export function mapDataQualityStatus(status) {
  return DATA_QUALITY_MAP[status] || DATA_QUALITY_MAP.poor
}

/**
 * Format source identifier to display name.
 * @param {string | null | undefined} sourceName
 */
export function formatSourceName(sourceName) {
  if (!sourceName) return NOT_AVAILABLE_TEXT
  if (SOURCE_LABELS[sourceName]) return SOURCE_LABELS[sourceName]
  return String(sourceName)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

/**
 * Format ISO fetched timestamp as "Updated N days ago" (never invents missing dates).
 * @param {string | null | undefined} isoString
 * @param {number} [nowMs]
 */
export function formatUpdatedAgo(isoString, nowMs = Date.now()) {
  if (!isoString) return 'Updated date not available'
  const parsed = Date.parse(isoString)
  if (Number.isNaN(parsed)) return 'Updated date not available'
  const diffDays = Math.max(0, Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24)))
  if (diffDays === 0) return 'Updated today'
  if (diffDays === 1) return 'Updated 1 day ago'
  return `Updated ${diffDays} days ago`
}

/**
 * Derive the four Label Snapshot tile values from product and analysis responses per DESIGN.md section 8.
 * Never fabricates scores or hides missing data.
 */
export function buildSnapshotTiles(product, analysis) {
  const nutritionFindings = analysis?.nutrition?.findings || []
  const aboveCount = nutritionFindings.filter((f) => f.status === 'above_threshold').length
  const nutritionValue =
    nutritionFindings.length > 0 ? `${aboveCount} above threshold` : NOT_AVAILABLE_TEXT

  const allergenFindings = analysis?.allergens?.findings || []
  const containsNames = allergenFindings
    .filter((f) => f.state === 'contains')
    .map((f) => formatTagLabel(f.allergen))
  const declaredFallback = (product?.allergens?.declared || []).map(formatTagLabel)

  let allergensValue
  if (containsNames.length > 0) {
    allergensValue = `Contains ${containsNames.join(', ')}`
  } else if (declaredFallback.length > 0) {
    allergensValue = `Contains ${declaredFallback.join(', ')}`
  } else if (
    product?.allergens?.unknown ||
    allergenFindings.length === 0 ||
    allergenFindings.some((f) => f.state === 'unknown')
  ) {
    allergensValue = 'Allergens unknown'
  } else if (allergenFindings.some((f) => f.state === 'conflicting')) {
    allergensValue = 'Conflicting info'
  } else if (allergenFindings.some((f) => f.state === 'may_contain')) {
    allergensValue = 'May contain traces'
  } else {
    allergensValue = 'Not declared'
  }

  const hasIngredientSource = Boolean(
    product?.ingredients?.source_text || (product?.ingredients?.normalized || []).length > 0,
  )
  const unmatchedCount = (analysis?.ingredients?.unmatched_terms || []).length
  let ingredientsValue = NOT_AVAILABLE_TEXT
  if (hasIngredientSource || unmatchedCount > 0) {
    ingredientsValue =
      unmatchedCount === 0
        ? 'All terms matched'
        : `${unmatchedCount} unmatched ${unmatchedCount === 1 ? 'term' : 'terms'}`
  }

  const dataQuality = analysis?.data_quality || product?.data_quality
  const missingCount = (dataQuality?.missing_fields || []).length
  const dataValue =
    dataQuality?.status === 'complete' && missingCount === 0
      ? 'Complete'
      : `Partial, ${missingCount} missing`

  return {
    nutritionValue,
    allergensValue,
    ingredientsValue,
    dataValue,
  }
}
