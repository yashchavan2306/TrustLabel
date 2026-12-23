import { getCurrentAccessToken } from '@/services/api'
import { validateBarcodeClient } from '@/utils/barcode'

const INITIAL_SUBMISSIONS = [
  {
    id: 'sub-123e4567-e89b-12d3-a456-426614174000',
    submitted_by: '123e4567-e89b-12d3-a456-426614174000',
    barcode: '8901234567899',
    product_name: 'Artisanal Multigrain Bread',
    brand: "Baker's Choice",
    ingredients_text: 'Whole wheat flour, water, yeast, salt, malt extract',
    nutrition: {
      basis: '100g',
      energy_kcal: 254,
      sugars_g: 3.2,
      saturated_fat_g: 0.6,
      salt_g: 1.1,
      sodium_mg: 440,
    },
    notes: 'Purchased at local organic store',
    status: 'pending_review',
    submitted_at: '2026-11-28T13:00:00Z',
    reviewed_by: null,
    reviewed_at: null,
    review_notes: null,
    ocr_result: {
      extracted_text:
        'INGREDIENTS: Whole wheat flour, water, yeast, salt, malt extract. Sugars 3.2g, Salt 1.1g per 100g.',
      confidence: 0.89,
      field_confidences: {
        ingredients_text: 0.75,
        sugars_g: 0.71,
        salt_g: 0.68,
        energy_kcal: 0.94,
      },
      parsed_fields: {
        ingredients_text: 'Whole wheat flour, water, yeast, salt, malt extract',
        energy_kcal: '254',
        sugars_g: '3.2',
        salt_g: '1.1',
      },
      is_suggestion: true,
    },
    images: [
      {
        id: 'img-123e4567-e89b-12d3-a456-426614174000',
        submission_id: 'sub-123e4567-e89b-12d3-a456-426614174000',
        image_type: 'ingredients',
        storage_path: 'submissions/sub-123e4567-e89b-12d3-a456-426614174000/ingredients.jpg',
        preview_url: null,
        created_at: '2026-11-28T13:05:00Z',
      },
    ],
  },
  {
    id: 'sub-223e4567-e89b-12d3-a456-426614174009',
    submitted_by: '123e4567-e89b-12d3-a456-426614174000',
    barcode: '8901234567814',
    product_name: 'Roasted Sesame Oats',
    brand: 'Grain Craft',
    ingredients_text: 'Rolled oats, roasted sesame seeds',
    nutrition: {
      basis: '100g',
      energy_kcal: 380,
      sugars_g: 1.5,
      saturated_fat_g: 1.2,
      salt_g: 0.05,
      sodium_mg: 20,
    },
    notes: 'Back nutrition panel slightly blurred on lower corner',
    status: 'correction_requested',
    submitted_at: '2026-11-29T09:00:00Z',
    reviewed_by: 'admin-user-uuid',
    reviewed_at: '2026-11-29T11:30:00Z',
    review_notes: 'Please re-upload a clearer nutrition table photo showing sodium/salt values.',
    ocr_result: null,
    images: [],
  },
]

let mockSubmissions = structuredClone(INITIAL_SUBMISSIONS)

function requireMockBearer() {
  const token = getCurrentAccessToken()
  if (!token) {
    throw {
      status: 401,
      error: {
        code: 'unauthorized',
        message: 'Authentication required.',
        details: null,
      },
    }
  }
  return token
}

function requireMockAdmin() {
  const token = requireMockBearer()
  if (!token.includes('admin-user-uuid')) {
    throw {
      status: 403,
      error: {
        code: 'forbidden',
        message: 'Administrator role required.',
        details: null,
      },
    }
  }
}

export function resetMockSubmissionsStore() {
  mockSubmissions = structuredClone(INITIAL_SUBMISSIONS)
}

export async function mockCreateSubmission(payload) {
  const token = requireMockBearer()
  const validation = validateBarcodeClient(payload?.barcode)
  if (!validation.valid) {
    throw {
      status: 422,
      error: {
        code: 'invalid_barcode',
        message: validation.error || 'Enter a valid barcode.',
        details: null,
      },
    }
  }
  const productName = String(payload?.product_name || '').trim()
  if (!productName) {
    throw {
      status: 422,
      error: {
        code: 'validation_error',
        message: 'Product name is required.',
        details: null,
      },
    }
  }

  const created = {
    id: `sub-${Date.now()}`,
    submitted_by: token.replace('mock-session-', ''),
    barcode: validation.barcode,
    product_name: productName,
    brand: payload?.brand ? String(payload.brand).trim() : null,
    ingredients_text: payload?.ingredients_text || null,
    nutrition: payload?.nutrition || null,
    notes: payload?.notes ? String(payload.notes).trim() : null,
    status: 'pending_review',
    submitted_at: new Date().toISOString(),
    reviewed_by: null,
    reviewed_at: null,
    review_notes: null,
    ocr_result: payload?.ocr_result || null,
    images: [],
  }

  mockSubmissions = [created, ...mockSubmissions]
  return structuredClone(created)
}

export async function mockUploadSubmissionImage(submissionId, { file, imageType, previewUrl }) {
  requireMockBearer()
  const target = mockSubmissions.find((s) => s.id === submissionId)
  if (!target) {
    throw {
      status: 404,
      error: { code: 'not_found', message: 'Submission not found.', details: null },
    }
  }

  const fileName = file?.name || `${imageType || 'front'}.jpg`
  const img = {
    id: `img-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    submission_id: submissionId,
    storage_path: `submissions/${submissionId}/${fileName}`,
    image_type: imageType || 'front',
    preview_url: previewUrl || null,
    created_at: new Date().toISOString(),
  }
  target.images = [...(target.images || []), img]
  return structuredClone(img)
}

export async function mockRunSubmissionOcr({
  submissionId = 'draft',
  imageName = 'label.jpg',
} = {}) {
  requireMockBearer()
  return {
    submission_id: submissionId,
    extracted_text: `OCR scan from ${imageName}: INGREDIENTS: Rolled oats, cane sugar, sunflower oil, sea salt. Nutrition per 100g: Energy 410 kcal, Sugars 12.5 g, Saturated Fat 1.8 g, Salt 0.45 g, Sodium 180 mg.`,
    confidence: 0.78,
    field_confidences: {
      ingredients_text: 0.74,
      energy_kcal: 0.91,
      sugars_g: 0.69,
      saturated_fat_g: 0.72,
      salt_g: 0.64,
      sodium_mg: 0.79,
    },
    parsed_fields: {
      basis: '100g',
      ingredients_text: 'Rolled oats, cane sugar, sunflower oil, sea salt',
      energy_kcal: '410',
      sugars_g: '12.5',
      saturated_fat_g: '1.8',
      salt_g: '0.45',
      sodium_mg: '180',
    },
    is_suggestion: true,
  }
}

export async function mockListMySubmissions({ page = 1, pageSize = 10 } = {}) {
  const token = requireMockBearer()
  const authId = token.replace('mock-session-', '')
  const mine = mockSubmissions.filter((s) => s.submitted_by === authId)
  const start = (Math.max(1, page) - 1) * pageSize
  return {
    items: structuredClone(mine.slice(start, start + pageSize)),
    page,
    page_size: pageSize,
    total: mine.length,
  }
}

export async function mockListAdminSubmissions({ status = '', page = 1, pageSize = 20 } = {}) {
  requireMockAdmin()
  const filtered = status ? mockSubmissions.filter((s) => s.status === status) : mockSubmissions
  const start = (Math.max(1, page) - 1) * pageSize
  return {
    items: structuredClone(filtered.slice(start, start + pageSize)),
    page,
    page_size: pageSize,
    total: filtered.length,
  }
}

export async function mockDecideAdminSubmission(
  submissionId,
  { decision, notes, normalizedProductData = null },
) {
  requireMockAdmin()
  const target = mockSubmissions.find((s) => s.id === submissionId)
  if (!target) {
    throw {
      status: 404,
      error: { code: 'not_found', message: 'Submission not found.', details: null },
    }
  }
  const validDecisions = ['approved', 'rejected', 'correction_requested']
  if (!validDecisions.includes(decision)) {
    throw {
      status: 422,
      error: { code: 'validation_error', message: 'Invalid review decision.', details: null },
    }
  }
  if (
    (decision === 'rejected' || decision === 'correction_requested') &&
    !String(notes || '').trim()
  ) {
    throw {
      status: 422,
      error: {
        code: 'validation_error',
        message: 'Review notes are required when rejecting or requesting correction.',
        details: null,
      },
    }
  }

  target.status = decision
  target.reviewed_by = 'admin-user-uuid'
  target.reviewed_at = new Date().toISOString()
  target.review_notes = String(notes || '').trim() || null
  if (normalizedProductData) {
    target.normalized_product_data = normalizedProductData
  }

  return {
    id: target.id,
    status: target.status,
    reviewed_by: target.reviewed_by,
    reviewed_at: target.reviewed_at,
    notes: target.review_notes,
  }
}
