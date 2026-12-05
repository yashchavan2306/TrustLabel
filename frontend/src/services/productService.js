import {
  mockFetchProductAnalysisByBarcode,
  mockFetchProductExplanationByBarcode,
} from '@/mocks/analysisFixtures'
import {
  mockCompareProducts,
  mockGetProductAlternatives,
  mockSearchProducts,
} from '@/mocks/discoveryFixtures'
import { mockFetchProductByBarcode } from '@/mocks/productFixtures'
import { apiClient } from '@/services/api'

export const isUsingProductMocks = () => import.meta.env.VITE_USE_MOCKS === 'true'

/**
 * Retrieve normalized product details by barcode.
 * Controlled by VITE_USE_MOCKS so mock and live calls share one signature.
 *
 * @param {string} barcode
 */
export async function getProductByBarcode(barcode) {
  if (isUsingProductMocks()) {
    return mockFetchProductByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}`)
  return data
}

/**
 * Retrieve deterministic product intelligence analysis by barcode.
 * Controlled by VITE_USE_MOCKS so mock and live calls share one signature.
 *
 * @param {string} barcode
 */
export async function getProductAnalysisByBarcode(barcode) {
  if (isUsingProductMocks()) {
    return mockFetchProductAnalysisByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}/analysis`)
  return data
}

/**
 * Retrieve optional plain-language explanation for product analysis findings.
 * @param {string} barcode
 */
export async function getProductExplanationByBarcode(barcode) {
  if (isUsingProductMocks()) {
    return mockFetchProductExplanationByBarcode(barcode)
  }
  const { data } = await apiClient.get(
    `/products/${encodeURIComponent(barcode)}/explanation`,
  )
  return data
}

/**
 * Search the product catalog by query string with pagination.
 */
export async function searchProducts({ q, page = 1, pageSize = 4 } = {}) {
  if (isUsingProductMocks()) {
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
  if (isUsingProductMocks()) {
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
  if (isUsingProductMocks()) {
    return mockGetProductAlternatives(barcode)
  }
  const { data } = await apiClient.get(
    `/products/${encodeURIComponent(barcode)}/alternatives`,
  )
  return data
}
