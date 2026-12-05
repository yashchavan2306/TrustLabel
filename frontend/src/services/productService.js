import { mockFetchProductAnalysisByBarcode } from '@/mocks/analysisFixtures'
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
