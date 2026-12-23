import {
  isAlternativesMocked,
  isCompareMocked,
  isProductLookupMocked,
  isSearchMocked,
} from '@/config/featureMocks'
import {
  mockCompareProducts,
  mockGetProductAlternatives,
  mockSearchProducts,
} from '@/mocks/discoveryFixtures'
import { mockFetchProductByBarcode } from '@/mocks/productFixtures'
import { getAnalysisByBarcode, getProductExplanationByBarcode } from '@/services/analysisService'
import { apiClient } from '@/services/api'

export const isUsingProductMocks = () => isProductLookupMocked()
export const isUsingCompareMocks = () => isCompareMocked()
export const isUsingSearchMocks = () => isSearchMocked()
export const isUsingAlternativesMocks = () => isAlternativesMocked()

/**
 * Retrieve normalized product details by barcode.
 */
export async function getProductByBarcode(barcode) {
  if (isProductLookupMocked()) {
    return mockFetchProductByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}`)
  return data
}

/**
 * Retrieve deterministic product intelligence analysis by barcode (delegates to analysisService).
 */
export function getProductAnalysisByBarcode(barcode) {
  return getAnalysisByBarcode(barcode)
}

export { getProductExplanationByBarcode }

/**
 * Search the product catalog by query string with pagination.
 */
export async function searchProducts({ q, page = 1, pageSize = 4 } = {}) {
  if (isSearchMocked()) {
    return mockSearchProducts({ q, page, pageSize })
  }
  const { data } = await apiClient.get('/products/search', {
    params: { q, page, page_size: pageSize },
  })
  return data
}

/**
 * Compare 2-4 products on a single measurement basis.
 * @param {string[]} barcodes
 */
export async function compareProducts(barcodes) {
  if (isCompareMocked()) {
    return mockCompareProducts(barcodes)
  }
  const { data } = await apiClient.post('/products/compare', { barcodes })
  return data
}

/**
 * Retrieve comparable alternatives for a product barcode.
 * @param {string} barcode
 */
export async function getProductAlternatives(barcode) {
  if (isAlternativesMocked()) {
    return mockGetProductAlternatives(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}/alternatives`)
  return data
}
