import { validateBarcodeClient } from '@/utils/barcode'

/**
 * Contract-faithful mock responses for GET /api/v1/products/{barcode}.
 * Includes nulls, unmatched ingredients, stale warning, and contract error shapes.
 */
export const MOCK_PRODUCTS_BY_BARCODE = {
  '8901234567890': {
    status: 'found',
    freshness_warning: null,
    product: {
      barcode: '8901234567890',
      name: 'Whole Grain Breakfast Flakes',
      brand: 'Morning Harvest',
      categories: ['Breakfast cereals', 'Flakes'],
      image_url:
        'https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg',
      ingredients: {
        source_text: 'Whole grain wheat (85%), sugar, salt, barley malt extract',
        normalized: [
          {
            name: 'Whole grain wheat',
            match_status: 'reference_match',
            function: null,
            ins_code: null,
          },
          {
            name: 'Sugar',
            match_status: 'reference_match',
            function: 'Sweetener',
            ins_code: null,
          },
          {
            name: 'Salt',
            match_status: 'reference_match',
            function: 'Seasoning',
            ins_code: null,
          },
          {
            name: 'Barley malt extract',
            match_status: 'reference_match',
            function: 'Flavoring',
            ins_code: null,
          },
        ],
      },
      nutrition: {
        basis: '100g',
        energy_kcal: 365.0,
        carbohydrates_g: 75.0,
        sugars_g: 14.0,
        fat_g: 2.5,
        saturated_fat_g: 0.5,
        protein_g: 9.0,
        fibre_g: 10.0,
        sodium_mg: 380.0,
        salt_g: 0.95,
      },
      allergens: {
        declared: ['en:gluten'],
        traces: ['en:milk', 'en:nuts'],
        unknown: false,
      },
    },
    source: {
      name: 'open_food_facts',
      fetched_at: '2026-11-28T12:00:00Z',
      last_modified: '2026-11-20T08:30:00Z',
    },
    data_quality: {
      status: 'complete',
      missing_fields: [],
    },
  },

  '8901491101837': {
    status: 'found',
    freshness_warning: null,
    product: {
      barcode: '8901491101837',
      name: 'Masala Potato Chips',
      brand: null,
      categories: ['Snacks', 'Salty snacks'],
      image_url: null,
      ingredients: {
        source_text:
          'Potatoes, Edible Vegetable Oil (Palmolein), Spices & Condiments (Chili, Turmeric), Iodised Salt, Emulsifiers (471, 322)',
        normalized: [
          {
            name: 'Potatoes',
            match_status: 'unmatched',
            function: null,
            ins_code: null,
          },
          {
            name: 'Palm oil',
            match_status: 'reference_match',
            function: 'Fat / Oil',
            ins_code: null,
          },
          {
            name: 'Spices & Condiments (Chili, Turmeric)',
            match_status: 'unmatched',
            function: null,
            ins_code: null,
          },
          {
            name: 'Salt',
            match_status: 'reference_match',
            function: 'Seasoning',
            ins_code: null,
          },
          {
            name: 'Mono- and diglycerides of fatty acids',
            match_status: 'reference_match',
            function: 'Emulsifier',
            ins_code: '471',
          },
          {
            name: 'Lecithins',
            match_status: 'reference_match',
            function: 'Emulsifier',
            ins_code: '322',
          },
        ],
      },
      nutrition: {
        basis: '100g',
        energy_kcal: 525.8,
        carbohydrates_g: null,
        sugars_g: null,
        fat_g: 34.0,
        saturated_fat_g: null,
        protein_g: 6.5,
        fibre_g: null,
        sodium_mg: null,
        salt_g: 1.6,
      },
      allergens: {
        declared: [],
        traces: ['en:milk'],
        unknown: true,
      },
    },
    source: {
      name: 'open_food_facts',
      fetched_at: '2026-12-01T09:15:00Z',
      last_modified: null,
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
  },

  '96385074': {
    status: 'stale',
    freshness_warning:
      'Showing cached product data because Open Food Facts is temporarily unavailable.',
    product: {
      barcode: '96385074',
      name: 'Plain Heritage Crackers',
      brand: 'Village Bakery',
      categories: [],
      image_url: null,
      ingredients: {
        source_text: null,
        normalized: [],
      },
      nutrition: {
        basis: null,
        energy_kcal: null,
        carbohydrates_g: null,
        sugars_g: null,
        fat_g: null,
        saturated_fat_g: null,
        protein_g: null,
        fibre_g: null,
        sodium_mg: null,
        salt_g: null,
      },
      allergens: {
        declared: [],
        traces: [],
        unknown: true,
      },
    },
    source: {
      name: 'open_food_facts',
      fetched_at: '2026-10-15T06:00:00Z',
      last_modified: null,
    },
    data_quality: {
      status: 'poor',
      missing_fields: ['ingredients_text', 'nutrition.basis', 'allergens'],
    },
  },

  '5000112637922': {
    status: 'found',
    freshness_warning: null,
    product: {
      barcode: '5000112637922',
      name: 'Assorted Spiced Bakery Biscuits',
      brand: 'Town Baker',
      categories: ['Biscuits and cakes', 'Spiced biscuits'],
      image_url: null,
      ingredients: {
        source_text:
          'Refined wheat flour, palm oil, invert sugar syrup, milk solids, spice blend, raising agent (INS 500ii)',
        normalized: [
          {
            name: 'Refined wheat flour',
            match_status: 'reference_match',
            function: null,
            ins_code: null,
          },
          {
            name: 'Palm oil',
            match_status: 'reference_match',
            function: 'Fat / Oil',
            ins_code: null,
          },
          {
            name: 'Invert sugar syrup',
            match_status: 'reference_match',
            function: 'Sweetener',
            ins_code: null,
          },
          {
            name: 'Milk solids',
            match_status: 'reference_match',
            function: null,
            ins_code: null,
          },
          {
            name: 'Spice blend',
            match_status: 'unmatched',
            function: null,
            ins_code: null,
          },
          {
            name: 'Sodium bicarbonate',
            match_status: 'reference_match',
            function: 'Raising agent',
            ins_code: '500ii',
          },
        ],
      },
      nutrition: {
        basis: '100g',
        energy_kcal: 470.0,
        carbohydrates_g: 68.0,
        sugars_g: 24.5,
        fat_g: 18.0,
        saturated_fat_g: 8.5,
        protein_g: 6.2,
        fibre_g: null,
        sodium_mg: 420.0,
        salt_g: 1.05,
      },
      allergens: {
        declared: ['en:gluten', 'en:milk'],
        traces: ['en:nuts'],
        unknown: false,
      },
    },
    source: {
      name: 'open_food_facts',
      fetched_at: '2026-12-03T11:30:00Z',
      last_modified: null,
    },
    data_quality: {
      status: 'partial',
      missing_fields: ['image_url', 'nutrition.fibre_g'],
    },
  },
}

export const MOCK_ERROR_BARCODES = {
  '036000291452': {
    status: 404,
    error: {
      code: 'product_not_found',
      message: "Product '036000291452' was not found.",
      details: null,
    },
  },
  '10012345678902': {
    status: 502,
    error: {
      code: 'source_unavailable',
      message: 'Open Food Facts API is temporarily unavailable.',
      details: null,
    },
  },
}

export const MOCK_BARCODE_DEMOS = [
  { barcode: '8901234567890', label: 'Full product' },
  { barcode: '8901491101837', label: 'Partial (many nulls)' },
  { barcode: '96385074', label: 'Stale + poor quality' },
  { barcode: '5000112637922', label: 'All allergen states' },
  { barcode: '036000291452', label: 'Not found (404)' },
  { barcode: '10012345678902', label: 'Source error (502)' },
]

/**
 * Mock lookup simulating GET /api/v1/products/{barcode} with contract errors.
 * @param {string} barcode
 */
export async function mockFetchProductByBarcode(barcode) {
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

  const product = MOCK_PRODUCTS_BY_BARCODE[validation.barcode]
  if (!product) {
    throw {
      status: 404,
      error: {
        code: 'product_not_found',
        message: `Product '${validation.barcode}' was not found.`,
        details: null,
      },
    }
  }

  return structuredClone(product)
}
