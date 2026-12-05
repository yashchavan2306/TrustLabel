import { MOCK_ERROR_BARCODES } from '@/mocks/productFixtures'
import { buildMockPersonalization } from '@/mocks/userFixtures'
import { validateBarcodeClient } from '@/utils/barcode'

/**
 * Contract-faithful mock responses for GET /api/v1/products/{barcode}/analysis.
 * Covers full analysis, partial-data/null findings, insufficient-evidence records,
 * and all five allergen states (contains, may_contain, not_declared, unknown, conflicting).
 */
export const MOCK_ANALYSES_BY_BARCODE = {
  '8901234567890': {
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    nutrition: {
      findings: [
        {
          field: 'sugars_g',
          value: 14.0,
          unit: 'g',
          basis: '100g',
          status: 'above_threshold',
          threshold: {
            value: 10.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Total sugars (14.0 g per 100g) exceed the configured 10.0 g reference threshold.',
        },
        {
          field: 'saturated_fat_g',
          value: 0.5,
          unit: 'g',
          basis: '100g',
          status: 'within_threshold',
          threshold: {
            value: 5.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Saturated fat (0.5 g per 100g) does not exceed the 5.0 g reference threshold.',
        },
        {
          field: 'sodium_mg',
          value: 380.0,
          unit: 'mg',
          basis: '100g',
          status: 'within_threshold',
          threshold: {
            value: 600.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Sodium (380.0 mg per 100g) does not exceed the 600.0 mg reference threshold.',
        },
      ],
    },
    ingredients: {
      parser_confidence: 0.94,
      unmatched_terms: [],
    },
    allergens: {
      findings: [
        {
          allergen: 'gluten',
          state: 'contains',
          evidence: [
            'Declared on label: en:gluten',
            'Matched in ingredients list: Whole grain wheat, Barley malt extract',
          ],
        },
        {
          allergen: 'milk',
          state: 'may_contain',
          evidence: ['Declared in traces tag: en:milk'],
        },
        {
          allergen: 'nuts',
          state: 'may_contain',
          evidence: ['Declared in traces tag: en:nuts'],
        },
      ],
    },
    processing: {
      classification: 'processed',
      evidence: ['Manufactured flaked grain product with added sugar and salt'],
    },
    data_quality: {
      status: 'complete',
      missing_fields: [],
    },
    assessment: {
      score: null,
      status: 'not_scored',
      rule_version: '1.0',
    },
    personalization: null,
  },

  '8901491101837': {
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    nutrition: {
      findings: [
        {
          field: 'fat_g',
          value: 34.0,
          unit: 'g',
          basis: '100g',
          status: 'above_threshold',
          threshold: {
            value: 20.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Total fat (34.0 g per 100g) exceeds the configured 20.0 g reference threshold.',
        },
        {
          field: 'salt_g',
          value: 1.6,
          unit: 'g',
          basis: '100g',
          status: 'above_threshold',
          threshold: {
            value: 1.5,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Salt (1.6 g per 100g) exceeds the configured 1.5 g reference threshold.',
        },
        {
          field: 'sugars_g',
          value: null,
          unit: 'g',
          basis: '100g',
          status: 'insufficient_data',
          threshold: {
            value: 10.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Sugars value is missing from label nutrition data and could not be checked against the threshold.',
        },
        {
          field: 'saturated_fat_g',
          value: null,
          unit: 'g',
          basis: '100g',
          status: 'insufficient_data',
          threshold: {
            value: 5.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Saturated fat value is missing from label nutrition data and was not substituted with zero.',
        },
      ],
    },
    ingredients: {
      parser_confidence: 0.67,
      unmatched_terms: ['Potatoes', 'Spices & Condiments (Chili, Turmeric)'],
    },
    allergens: {
      findings: [
        {
          allergen: 'milk',
          state: 'may_contain',
          evidence: ['Declared in traces tag: en:milk'],
        },
        {
          allergen: 'soybeans',
          state: 'unknown',
          evidence: [
            'Allergen completeness flag is unknown on source record; Lecithins (INS 322) botanical origin unspecified',
          ],
        },
      ],
    },
    processing: {
      classification: 'ultra_processed',
      evidence: ['Contains industrial emulsifier: Mono- and diglycerides (INS 471)', 'Contains emulsifier: Lecithins (INS 322)'],
    },
    data_quality: {
      status: 'partial',
      missing_fields: [
        'brand',
        'image_url',
        'nutrition.carbohydrates_g',
        'nutrition.sugars_g',
        'nutrition.saturated_fat_g',
        'nutrition.fibre_g',
        'nutrition.sodium_mg',
        'allergens',
      ],
    },
    assessment: {
      score: null,
      status: 'not_scored',
      rule_version: '1.0',
    },
    personalization: null,
  },

  '96385074': {
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    nutrition: {
      findings: [],
    },
    ingredients: {
      parser_confidence: null,
      unmatched_terms: [],
    },
    allergens: {
      findings: [
        {
          allergen: 'gluten',
          state: 'unknown',
          evidence: ['No ingredient list or allergen declarations present on cached record'],
        },
      ],
    },
    processing: {
      classification: 'insufficient_evidence',
      evidence: ['Ingredient list text is missing; processing classification cannot be determined'],
    },
    data_quality: {
      status: 'poor',
      missing_fields: [
        'ingredients_text',
        'nutrition.basis',
        'nutrition.sugars_g',
        'allergens',
      ],
    },
    assessment: {
      score: null,
      status: 'not_scored',
      rule_version: '1.0',
    },
    personalization: null,
  },

  '5000112637922': {
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    nutrition: {
      findings: [
        {
          field: 'sugars_g',
          value: 24.5,
          unit: 'g',
          basis: '100g',
          status: 'above_threshold',
          threshold: {
            value: 10.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Total sugars (24.5 g per 100g) exceed the configured 10.0 g reference threshold.',
        },
        {
          field: 'saturated_fat_g',
          value: 8.5,
          unit: 'g',
          basis: '100g',
          status: 'above_threshold',
          threshold: {
            value: 5.0,
            source: 'WHO / FSSAI Reference',
            version: '1.0',
          },
          explanation:
            'Saturated fat (8.5 g per 100g) exceeds the configured 5.0 g reference threshold.',
        },
      ],
    },
    ingredients: {
      parser_confidence: 0.83,
      unmatched_terms: ['Spice blend'],
    },
    allergens: {
      findings: [
        {
          allergen: 'gluten',
          state: 'contains',
          evidence: [
            'Declared on label: en:gluten',
            'Matched in ingredients list: Refined wheat flour',
          ],
        },
        {
          allergen: 'nuts',
          state: 'may_contain',
          evidence: ['Declared in traces tag: en:nuts'],
        },
        {
          allergen: 'peanuts',
          state: 'not_declared',
          evidence: [
            'No peanut declarations found in label tags or parsed ingredients (not an absence guarantee)',
          ],
        },
        {
          allergen: 'soybeans',
          state: 'unknown',
          evidence: [
            'Composite term "Spice blend" lacks sub-ingredient breakdown; source status is incomplete',
          ],
        },
        {
          allergen: 'milk',
          state: 'conflicting',
          evidence: [
            'Ingredient text lists "milk solids", while source tag metadata marked dairy declaration ambiguous',
          ],
        },
      ],
    },
    processing: {
      classification: 'ultra_processed',
      evidence: [
        'Contains invert sugar syrup',
        'Contains raising agent Sodium bicarbonate (INS 500ii)',
      ],
    },
    data_quality: {
      status: 'partial',
      missing_fields: ['image_url', 'nutrition.fibre_g'],
    },
    assessment: {
      score: null,
      status: 'not_scored',
      rule_version: '1.0',
    },
    personalization: null,
  },
}

/**
 * Mock lookup simulating GET /api/v1/products/{barcode}/analysis.
 * @param {string} barcode
 */
export async function mockFetchProductAnalysisByBarcode(barcode) {
  await new Promise((resolve) => setTimeout(resolve, 180))

  const validation = validateBarcodeClient(barcode)
  if (!validation.valid) {
    throw {
      status: 422,
      error: {
        code: 'invalid_barcode',
        message: validation.error || 'Invalid barcode.',
        details: null,
      },
    }
  }

  if (MOCK_ERROR_BARCODES[validation.barcode]) {
    throw MOCK_ERROR_BARCODES[validation.barcode]
  }

  const analysis = MOCK_ANALYSES_BY_BARCODE[validation.barcode]
  if (!analysis) {
    throw {
      status: 404,
      error: {
        code: 'product_not_found',
        message: `Product analysis for '${validation.barcode}' was not found.`,
        details: null,
      },
    }
  }

  const cloned = structuredClone(analysis)
  cloned.personalization = buildMockPersonalization(cloned)
  return cloned
}

export const MOCK_EXPLANATIONS_BY_BARCODE = {
  '8901234567890': {
    barcode: '8901234567890',
    explanation:
      'Whole Grain Breakfast Flakes exceeds configured thresholds for sugars (14.0 g per 100 g). Gluten is declared on the label, with precautionary traces of milk and nuts.',
    source: 'ai',
    cached: false,
    data_gaps_noted: [],
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    disclaimer:
      'This summary is derived from available product label data only. It is not medical advice and does not guarantee product safety or absence of allergens.',
  },
  '8901491101837': {
    barcode: '8901491101837',
    explanation:
      'Masala Potato Chips exceeds thresholds for total fat (34.0 g per 100 g) and salt (1.6 g per 100 g). Sugars, saturated fat, fibre, sodium, and complete allergen declarations are missing.',
    source: 'deterministic',
    cached: true,
    data_gaps_noted: ['nutrition.sugars_g', 'nutrition.saturated_fat_g', 'allergens'],
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    disclaimer:
      'This summary is derived from available product label data only. It is not medical advice and does not guarantee product safety or absence of allergens.',
  },
  '5000112637922': {
    barcode: '5000112637922',
    explanation:
      'Assorted Spiced Bakery Biscuits exceeds thresholds for sugars and saturated fat, and reports multiple allergen states including conflicting dairy evidence.',
    source: 'ai',
    cached: false,
    data_gaps_noted: ['nutrition.fibre_g'],
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    disclaimer:
      'This summary is derived from available product label data only. It is not medical advice and does not guarantee product safety or absence of allergens.',
  },
  '96385074': {
    barcode: '96385074',
    explanation: null,
    source: 'deterministic',
    cached: false,
    data_gaps_noted: ['ingredients_text', 'nutrition.basis', 'allergens'],
    rule_versions: {
      nutrition: '1.0',
      ingredients: '1.0',
      allergens: '1.0',
      processing: '1.0',
    },
    disclaimer:
      'This summary is derived from available product label data only. It is not medical advice and does not guarantee product safety or absence of allergens.',
  },
}

/**
 * Mock lookup simulating GET /api/v1/products/{barcode}/explanation.
 * @param {string} barcode
 */
export async function mockFetchProductExplanationByBarcode(barcode) {
  await new Promise((resolve) => setTimeout(resolve, 120))

  const validation = validateBarcodeClient(barcode)
  if (!validation.valid) {
    throw {
      status: 422,
      error: {
        code: 'invalid_barcode',
        message: validation.error || 'Invalid barcode.',
        details: null,
      },
    }
  }

  if (MOCK_ERROR_BARCODES[validation.barcode]) {
    throw MOCK_ERROR_BARCODES[validation.barcode]
  }

  const record = MOCK_EXPLANATIONS_BY_BARCODE[validation.barcode]
  if (!record) {
    throw {
      status: 404,
      error: {
        code: 'product_not_found',
        message: `Product explanation for '${validation.barcode}' was not found.`,
        details: null,
      },
    }
  }

  return structuredClone(record)
}
