import { validateBarcodeClient } from '@/utils/barcode'

/**
 * Shared discovery catalog + nutrition/allergen/ingredient summaries used by
 * mock GET /products/search, POST /products/compare, and GET /products/{barcode}/alternatives.
 */
export const MOCK_DISCOVERY_PRODUCTS = {
  '8901234567890': {
    barcode: '8901234567890',
    name: 'Whole Grain Breakfast Flakes',
    brand: 'Morning Harvest',
    categories: ['Breakfast cereals', 'Flakes'],
    image_url:
      'https://images.openfoodfacts.org/images/products/890/123/456/7890/front_en.jpg',
    basis: '100g',
    nutrition: {
      energy_kcal: 365.0,
      sugars_g: 14.0,
      saturated_fat_g: 0.5,
      fibre_g: 10.0,
      sodium_mg: 380.0,
    },
    allergens: {
      unknown: false,
      declared: ['en:gluten'],
      traces: ['en:milk', 'en:nuts'],
      findings: [
        {
          allergen: 'gluten',
          state: 'contains',
          evidence: ['Declared on label: en:gluten'],
        },
        {
          allergen: 'milk',
          state: 'may_contain',
          evidence: ['Declared in traces: en:milk'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.94,
      matched_count: 4,
      unmatched_terms: [],
    },
  },

  '8901234567814': {
    barcode: '8901234567814',
    name: 'Organic Oat Flakes',
    brand: 'Pure Organics',
    categories: ['Breakfast cereals', 'Flakes'],
    image_url: null,
    basis: '100g',
    nutrition: {
      energy_kcal: 340.0,
      sugars_g: 4.5,
      saturated_fat_g: 0.7,
      fibre_g: 11.2,
      sodium_mg: 150.0,
    },
    allergens: {
      unknown: false,
      declared: ['en:gluten'],
      traces: [],
      findings: [
        {
          allergen: 'gluten',
          state: 'contains',
          evidence: ['Declared on label: en:gluten'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.96,
      matched_count: 3,
      unmatched_terms: [],
    },
  },

  '8901234567821': {
    barcode: '8901234567821',
    name: 'Crunchy Multigrain Flakes',
    brand: 'Harvest Kitchen',
    categories: ['Breakfast cereals', 'Flakes'],
    image_url: null,
    basis: '100g',
    nutrition: {
      energy_kcal: 358.0,
      sugars_g: 8.0,
      saturated_fat_g: 1.1,
      fibre_g: null,
      sodium_mg: null,
    },
    allergens: {
      unknown: true,
      declared: [],
      traces: ['en:nuts'],
      findings: [
        {
          allergen: 'gluten',
          state: 'unknown',
          evidence: ['Allergen completeness flag is unknown on source label'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.78,
      matched_count: 4,
      unmatched_terms: ['Ancient grain crisp mix'],
    },
  },

  '8901234567838': {
    barcode: '8901234567838',
    name: 'Crisp Millet Flakes',
    brand: 'Simple Grains',
    categories: ['Breakfast cereals', 'Flakes'],
    image_url: null,
    basis: '100g',
    nutrition: {
      energy_kcal: 350.0,
      sugars_g: 6.2,
      saturated_fat_g: 0.4,
      fibre_g: 8.4,
      sodium_mg: 190.0,
    },
    allergens: {
      unknown: false,
      declared: [],
      traces: [],
      findings: [
        {
          allergen: 'gluten',
          state: 'not_declared',
          evidence: ['Not listed in label tags or parsed millet flake ingredients'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.91,
      matched_count: 3,
      unmatched_terms: [],
    },
  },

  '8901234567845': {
    barcode: '8901234567845',
    name: 'Classic Bran Flakes',
    brand: 'Morning Harvest',
    categories: ['Breakfast cereals', 'Flakes'],
    image_url: null,
    basis: '100g',
    nutrition: {
      energy_kcal: 332.0,
      sugars_g: 9.0,
      saturated_fat_g: 0.5,
      fibre_g: 14.5,
      sodium_mg: 310.0,
    },
    allergens: {
      unknown: false,
      declared: ['en:gluten'],
      traces: [],
      findings: [
        {
          allergen: 'gluten',
          state: 'contains',
          evidence: ['Declared on label: en:gluten'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.9,
      matched_count: 4,
      unmatched_terms: [],
    },
  },

  '8901234567852': {
    barcode: '8901234567852',
    name: 'Citrus Spark Hydration Drink',
    brand: 'Clear Springs',
    categories: ['Beverages', 'Flavored drinks'],
    image_url: null,
    basis: '100ml',
    nutrition: {
      energy_kcal: 18.0,
      sugars_g: 4.2,
      saturated_fat_g: 0.0,
      fibre_g: 0.0,
      sodium_mg: 45.0,
    },
    allergens: {
      unknown: false,
      declared: [],
      traces: [],
      findings: [],
    },
    ingredientsSummary: {
      parser_confidence: 0.89,
      matched_count: 3,
      unmatched_terms: [],
    },
  },

  '8901491101837': {
    barcode: '8901491101837',
    name: 'Masala Potato Chips',
    brand: null,
    categories: ['Snacks', 'Salty snacks'],
    image_url: null,
    basis: '100g',
    nutrition: {
      energy_kcal: 525.8,
      sugars_g: null,
      saturated_fat_g: null,
      fibre_g: null,
      sodium_mg: null,
    },
    allergens: {
      unknown: true,
      declared: [],
      traces: ['en:milk'],
      findings: [
        {
          allergen: 'milk',
          state: 'may_contain',
          evidence: ['Declared in traces: en:milk'],
        },
      ],
    },
    ingredientsSummary: {
      parser_confidence: 0.67,
      matched_count: 4,
      unmatched_terms: ['Potatoes', 'Spices & Condiments (Chili, Turmeric)'],
    },
  },

  '96385074': {
    barcode: '96385074',
    name: 'Plain Heritage Crackers',
    brand: 'Village Bakery',
    categories: [],
    image_url: null,
    basis: null,
    nutrition: {
      energy_kcal: null,
      sugars_g: null,
      saturated_fat_g: null,
      fibre_g: null,
      sodium_mg: null,
    },
    allergens: {
      unknown: true,
      declared: [],
      traces: [],
      findings: [],
    },
    ingredientsSummary: {
      parser_confidence: null,
      matched_count: 0,
      unmatched_terms: [],
    },
  },
}

export const COMPARE_METRICS = [
  { metric: 'energy_kcal', label: 'Energy', unit: 'kcal' },
  { metric: 'sugars_g', label: 'Sugars', unit: 'g' },
  { metric: 'saturated_fat_g', label: 'Saturated Fat', unit: 'g' },
  { metric: 'fibre_g', label: 'Dietary Fibre', unit: 'g' },
  { metric: 'sodium_mg', label: 'Sodium', unit: 'mg' },
]

export const MOCK_ALTERNATIVES_MAP = {
  '8901234567890': [
    {
      product: {
        barcode: '8901234567814',
        name: 'Organic Oat Flakes',
        brand: 'Pure Organics',
        categories: ['Breakfast cereals', 'Flakes'],
        image_url: null,
      },
      reason:
        'Lower sugars (4.5 g vs 14.0 g per 100 g) and lower sodium (150.0 mg vs 380.0 mg per 100 g) in the same category.',
    },
    {
      product: {
        barcode: '8901234567838',
        name: 'Crisp Millet Flakes',
        brand: 'Simple Grains',
        categories: ['Breakfast cereals', 'Flakes'],
        image_url: null,
      },
      reason:
        'Lower sugars (6.2 g vs 14.0 g per 100 g) with millet grain base in the same category.',
    },
    {
      product: {
        barcode: '8901234567845',
        name: 'Classic Bran Flakes',
        brand: 'Morning Harvest',
        categories: ['Breakfast cereals', 'Flakes'],
        image_url: null,
      },
      reason:
        'Higher dietary fibre (14.5 g vs 10.0 g per 100 g) and lower sugars (9.0 g vs 14.0 g per 100 g).',
    },
  ],
  '8901234567821': [
    {
      product: {
        barcode: '8901234567814',
        name: 'Organic Oat Flakes',
        brand: 'Pure Organics',
        categories: ['Breakfast cereals', 'Flakes'],
        image_url: null,
      },
      reason:
        'Lower sugars (4.5 g vs 8.0 g per 100 g) and complete allergen & fibre fields.',
    },
  ],
}

export async function mockSearchProducts({ q, page = 1, pageSize = 4 } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 120))
  const term = String(q || '').trim().toLowerCase()

  if (!term) {
    return {
      items: [],
      page: 1,
      page_size: pageSize,
      total: 0,
    }
  }

  const matches = Object.values(MOCK_DISCOVERY_PRODUCTS).filter((item) => {
    const haystack = [item.name, item.brand, item.barcode, ...(item.categories || [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(term)
  })

  const safePage = Math.max(1, Number(page) || 1)
  const safeSize = Math.max(1, Number(pageSize) || 20)
  const start = (safePage - 1) * safeSize

  return {
    items: matches.slice(start, start + safeSize).map((item) => ({
      barcode: item.barcode,
      name: item.name,
      brand: item.brand,
      image_url: item.image_url,
    })),
    page: safePage,
    page_size: safeSize,
    total: matches.length,
  }
}

export async function mockCompareProducts(barcodes = []) {
  await new Promise((resolve) => setTimeout(resolve, 140))

  if (!Array.isArray(barcodes) || barcodes.length < 2 || barcodes.length > 4) {
    throw {
      status: 422,
      error: {
        code: 'validation_error',
        message: 'Select between 2 and 4 valid product barcodes to compare.',
        details: null,
      },
    }
  }

  const products = barcodes.map((raw) => {
    const validation = validateBarcodeClient(raw)
    if (!validation.valid) {
      throw {
        status: 422,
        error: {
          code: 'invalid_barcode',
          message: validation.error || `Invalid barcode "${raw}".`,
          details: null,
        },
      }
    }
    const found = MOCK_DISCOVERY_PRODUCTS[validation.barcode]
    if (!found) {
      throw {
        status: 404,
        error: {
          code: 'product_not_found',
          message: `Product '${validation.barcode}' was not found.`,
          details: null,
        },
      }
    }
    return found
  })

  const bases = products.map((p) => p.basis)
  if (bases.some((b) => !b)) {
    return {
      comparable: false,
      reason:
        'Measurement basis is missing for one or more selected products, so nutrients cannot be compared safely on a single basis.',
      basis: null,
      rows: [],
      differences: [],
      allergen_findings: [],
      ingredient_summary: [],
    }
  }

  const uniqueBases = new Set(bases)
  if (uniqueBases.size > 1) {
    return {
      comparable: false,
      reason: `Products use incompatible measurement bases (${Array.from(uniqueBases).join(' vs ')}). Select products measured on the same basis.`,
      basis: null,
      rows: [],
      differences: [],
      allergen_findings: [],
      ingredient_summary: [],
    }
  }

  const sharedBasis = bases[0]
  const rows = COMPARE_METRICS.map(({ metric, label, unit }) => ({
    metric,
    label,
    unit,
    values: Object.fromEntries(products.map((p) => [p.barcode, p.nutrition[metric] ?? null])),
  }))

  const differences = []
  const baseProd = products[0]
  for (const other of products.slice(1)) {
    const baseSugar = baseProd.nutrition.sugars_g
    const otherSugar = other.nutrition.sugars_g
    if (baseSugar !== null && otherSugar !== null && baseSugar !== otherSugar) {
      const diff = Math.abs(baseSugar - otherSugar).toFixed(1)
      const higher = baseSugar > otherSugar ? baseProd : other
      const lower = baseSugar > otherSugar ? other : baseProd
      differences.push(
        `${higher.name} has ${diff} g higher sugars per ${sharedBasis} than ${lower.name}.`,
      )
    }

    const baseSodium = baseProd.nutrition.sodium_mg
    const otherSodium = other.nutrition.sodium_mg
    if (baseSodium !== null && otherSodium !== null && baseSodium !== otherSodium) {
      const diff = Math.abs(baseSodium - otherSodium).toFixed(1)
      const higher = baseSodium > otherSodium ? baseProd : other
      const lower = baseSodium > otherSodium ? other : baseProd
      differences.push(
        `${higher.name} has ${diff} mg higher sodium per ${sharedBasis} than ${lower.name}.`,
      )
    }
  }

  if (differences.length === 0) {
    differences.push(
      'One or more comparable nutrient values are missing; see Not available cells in the table above.',
    )
  }

  return {
    comparable: true,
    reason: null,
    basis: sharedBasis,
    rows,
    differences,
    allergen_findings: products.map((p) => ({
      barcode: p.barcode,
      name: p.name,
      unknown: p.allergens.unknown,
      declared: p.allergens.declared,
      traces: p.allergens.traces,
      findings: p.allergens.findings,
    })),
    ingredient_summary: products.map((p) => ({
      barcode: p.barcode,
      name: p.name,
      parser_confidence: p.ingredientsSummary.parser_confidence,
      matched_count: p.ingredientsSummary.matched_count,
      unmatched_terms: p.ingredientsSummary.unmatched_terms,
    })),
  }
}

export async function mockGetProductAlternatives(barcode) {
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

  if (!MOCK_DISCOVERY_PRODUCTS[validation.barcode]) {
    throw {
      status: 404,
      error: {
        code: 'product_not_found',
        message: `Product '${validation.barcode}' was not found.`,
        details: null,
      },
    }
  }

  return {
    items: structuredClone(MOCK_ALTERNATIVES_MAP[validation.barcode] || []),
  }
}
