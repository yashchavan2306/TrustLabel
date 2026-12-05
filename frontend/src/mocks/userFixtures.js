import { getCurrentAccessToken } from '@/services/api'

export const SUPPORTED_ALLERGENS = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'milk', label: 'Milk' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'nuts', label: 'Tree nuts' },
  { id: 'soybeans', label: 'Soybeans' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'fish', label: 'Fish' },
  { id: 'crustaceans', label: 'Crustaceans' },
  { id: 'sesame', label: 'Sesame' },
  { id: 'mustard', label: 'Mustard' },
]

export const DIET_PREFERENCE_OPTIONS = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten_free', label: 'Gluten-free preference' },
  { value: 'dairy_free', label: 'Dairy-free preference' },
]

export const AVOIDANCE_PREFERENCE_OPTIONS = [
  { value: 'palm_oil', label: 'Palm oil' },
  { value: 'artificial_sweeteners', label: 'Artificial sweeteners' },
  { value: 'added_sugar', label: 'Added sugars' },
]

const INITIAL_USER_PROFILE = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  auth_user_id: 'supabase-auth-user-id-string',
  email: 'alex@example.com',
  display_name: 'Alex Smith',
  dietary_goal: 'lower_sugar',
  created_at: '2026-11-28T10:00:00Z',
  updated_at: '2026-11-28T10:00:00Z',
}

const INITIAL_ALLERGIES = [
  {
    id: '223e4567-e89b-12d3-a456-426614174001',
    allergen_id: 'gluten',
    canonical_name: 'Gluten',
    created_at: '2026-11-28T10:15:00Z',
  },
  {
    id: '333e4567-e89b-12d3-a456-426614174002',
    allergen_id: 'milk',
    canonical_name: 'Milk',
    created_at: '2026-11-28T10:15:00Z',
  },
  {
    id: '443e4567-e89b-12d3-a456-426614174003',
    allergen_id: 'peanuts',
    canonical_name: 'Peanuts',
    created_at: '2026-11-28T10:15:00Z',
  },
]

const INITIAL_PREFERENCES = [
  {
    id: '553e4567-e89b-12d3-a456-426614174004',
    preference_type: 'diet',
    preference_value: 'vegetarian',
  },
  {
    id: '663e4567-e89b-12d3-a456-426614174005',
    preference_type: 'ingredient_avoidance',
    preference_value: 'palm_oil',
  },
]

const INITIAL_HISTORY = [
  {
    id: '993e4567-e89b-12d3-a456-426614174008',
    barcode: '8901234567890',
    product_name: 'Whole Grain Breakfast Flakes',
    brand: 'Morning Harvest',
    image_url:
      'https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg',
    scanned_at: '2026-12-04T09:30:00Z',
  },
  {
    id: '993e4567-e89b-12d3-a456-426614174009',
    barcode: '5000112637922',
    product_name: 'Assorted Spiced Bakery Biscuits',
    brand: 'Town Baker',
    image_url: null,
    scanned_at: '2026-12-03T17:15:00Z',
  },
  {
    id: '993e4567-e89b-12d3-a456-426614174010',
    barcode: '8901491101837',
    product_name: 'Masala Potato Chips',
    brand: null,
    image_url: null,
    scanned_at: '2026-12-02T14:20:00Z',
  },
  {
    id: '993e4567-e89b-12d3-a456-426614174011',
    barcode: '96385074',
    product_name: 'Plain Heritage Crackers',
    brand: 'Village Bakery',
    image_url: null,
    scanned_at: '2026-11-30T11:05:00Z',
  },
  {
    id: '993e4567-e89b-12d3-a456-426614174012',
    barcode: '8901234567890',
    product_name: 'Whole Grain Breakfast Flakes',
    brand: 'Morning Harvest',
    image_url:
      'https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg',
    scanned_at: '2026-11-29T08:45:00Z',
  },
  {
    id: '993e4567-e89b-12d3-a456-426614174013',
    barcode: '5000112637922',
    product_name: 'Assorted Spiced Bakery Biscuits',
    brand: 'Town Baker',
    image_url: null,
    scanned_at: '2026-11-27T19:00:00Z',
  },
]

let mockUserProfile = structuredClone(INITIAL_USER_PROFILE)
let mockAllergies = structuredClone(INITIAL_ALLERGIES)
let mockPreferences = structuredClone(INITIAL_PREFERENCES)
let mockHistory = structuredClone(INITIAL_HISTORY)

function requireMockAuth() {
  if (!getCurrentAccessToken()) {
    throw {
      status: 401,
      error: {
        code: 'unauthorized',
        message: 'Authentication required.',
        details: null,
      },
    }
  }
}

export function resetMockUserStore() {
  mockUserProfile = structuredClone(INITIAL_USER_PROFILE)
  mockAllergies = structuredClone(INITIAL_ALLERGIES)
  mockPreferences = structuredClone(INITIAL_PREFERENCES)
  mockHistory = structuredClone(INITIAL_HISTORY)
}

export function setMockHistoryForTests(items) {
  mockHistory = structuredClone(items)
}

export async function mockGetUserProfile() {
  requireMockAuth()
  return structuredClone(mockUserProfile)
}

export async function mockUpdateUserProfile(payload) {
  requireMockAuth()
  mockUserProfile = {
    ...mockUserProfile,
    display_name:
      payload?.display_name !== undefined
        ? payload.display_name
        : mockUserProfile.display_name,
    dietary_goal:
      payload?.dietary_goal !== undefined
        ? payload.dietary_goal
        : mockUserProfile.dietary_goal,
    updated_at: new Date().toISOString(),
  }
  return structuredClone(mockUserProfile)
}

export async function mockGetUserAllergies() {
  requireMockAuth()
  return { items: structuredClone(mockAllergies) }
}

export async function mockAddUserAllergy(allergenId) {
  requireMockAuth()
  const normalized = String(allergenId || '').trim().toLowerCase()
  if (!normalized) {
    throw {
      status: 422,
      error: {
        code: 'validation_error',
        message: 'Please select or enter an allergen.',
        details: null,
      },
    }
  }

  if (mockAllergies.some((item) => item.allergen_id === normalized)) {
    throw {
      status: 409,
      error: {
        code: 'conflict',
        message: `Allergy "${normalized}" is already declared.`,
        details: null,
      },
    }
  }

  const matched = SUPPORTED_ALLERGENS.find((a) => a.id === normalized)
  const created = {
    id: `allergy-${Date.now()}`,
    allergen_id: normalized,
    canonical_name:
      matched?.label || normalized.charAt(0).toUpperCase() + normalized.slice(1),
    created_at: new Date().toISOString(),
  }
  mockAllergies = [...mockAllergies, created]
  return structuredClone(created)
}

export async function mockRemoveUserAllergy(id) {
  requireMockAuth()
  const exists = mockAllergies.some((item) => item.id === id)
  if (!exists) {
    throw {
      status: 404,
      error: {
        code: 'not_found',
        message: 'Allergy entry not found.',
        details: null,
      },
    }
  }
  mockAllergies = mockAllergies.filter((item) => item.id !== id)
}

export async function mockGetUserPreferences() {
  requireMockAuth()
  return { items: structuredClone(mockPreferences) }
}

export async function mockUpdateUserPreferences(preferences) {
  requireMockAuth()
  const list = Array.isArray(preferences) ? preferences : []
  mockPreferences = list.map((pref, idx) => ({
    id: `pref-${Date.now()}-${idx}`,
    preference_type: pref.preference_type,
    preference_value: pref.preference_value,
  }))
  return { items: structuredClone(mockPreferences) }
}

export async function mockGetScanHistory({ page = 1, pageSize = 5 } = {}) {
  requireMockAuth()
  const safePage = Math.max(1, Number(page) || 1)
  const safeSize = Math.max(1, Number(pageSize) || 20)
  const start = (safePage - 1) * safeSize
  const items = mockHistory.slice(start, start + safeSize)
  return {
    items: structuredClone(items),
    page: safePage,
    page_size: safeSize,
    total: mockHistory.length,
  }
}

/**
 * Compute deterministic personalization items in mock mode when signed in,
 * matching contract states: "match" | "cannot_confirm" | "no_match_found".
 */
export function buildMockPersonalization(analysis) {
  if (!getCurrentAccessToken()) {
    return null
  }

  const findings = analysis?.allergens?.findings || []
  const missingAllergens = (analysis?.data_quality?.missing_fields || []).includes(
    'allergens',
  )

  const items = mockAllergies.map((declared) => {
    const matchFinding = findings.find(
      (f) => String(f.allergen).toLowerCase() === declared.allergen_id,
    )

    if (matchFinding) {
      if (matchFinding.state === 'contains') {
        return {
          allergen: declared.allergen_id,
          result: 'match',
          evidence: [
            `Matched user declared allergy to ${declared.canonical_name}`,
            ...(matchFinding.evidence || []),
          ],
        }
      }

      if (
        matchFinding.state === 'may_contain' ||
        matchFinding.state === 'unknown' ||
        matchFinding.state === 'conflicting'
      ) {
        return {
          allergen: declared.allergen_id,
          result: 'cannot_confirm',
          evidence: [
            `Product state for ${declared.canonical_name} is "${matchFinding.state}" and prevents confirmation`,
            ...(matchFinding.evidence || []),
          ],
        }
      }

      if (matchFinding.state === 'not_declared' && !missingAllergens) {
        return {
          allergen: declared.allergen_id,
          result: 'no_match_found',
          evidence: [
            `${declared.canonical_name} was not declared in available label data (verify physical packaging)`,
          ],
        }
      }
    }

    if (missingAllergens || findings.length === 0) {
      return {
        allergen: declared.allergen_id,
        result: 'cannot_confirm',
        evidence: [
          `Product allergen declarations are incomplete; cannot confirm ${declared.canonical_name} status`,
        ],
      }
    }

    return {
      allergen: declared.allergen_id,
      result: 'no_match_found',
      evidence: [
        `No evidence of ${declared.canonical_name} found in available product allergen findings`,
      ],
    }
  })

  return { items }
}
