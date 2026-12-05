import { mockFetchProductByBarcode } from '@/mocks/productFixtures'
import { apiClient } from '@/services/api'

export const isUsingProductMocks = () => import.meta.env.VITE_USE_MOCKS === 'true'

/**
 * Retrieve normalized product details by barcode.
 * Controlled by VITE_USE_MOCKS so mock and live calls share one signature.
 *
 * @param {string} barcode
 * @returns {Promise<import('@/mocks/productFixtures').MOCK_PRODUCTS_BY_BARCODE['8901234567890']>}
 */
export async function getProductByBarcode(barcode) {
  if (isUsingProductMocks()) {
    return mockFetchProductByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}`)
  return data
}
