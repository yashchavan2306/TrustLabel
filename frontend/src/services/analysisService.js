import { isAnalysisMocked } from '@/config/featureMocks'
import {
  mockFetchProductAnalysisByBarcode,
  mockFetchProductExplanationByBarcode,
} from '@/mocks/analysisFixtures'
import { apiClient } from '@/services/api'

export const isUsingAnalysisMocks = () => isAnalysisMocked()

/**
 * Retrieve deterministic rule-based product analysis from GET /api/v1/products/{barcode}/analysis.
 * Shares an identical signature across mock and live backend modes controlled by VITE_USE_MOCKS.
 *
 * @param {string} barcode
 */
export async function getAnalysisByBarcode(barcode) {
  if (isAnalysisMocked()) {
    return mockFetchProductAnalysisByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}/analysis`)
  return data
}

/**
 * Retrieve optional plain-language explanation for product analysis findings.
 *
 * @param {string} barcode
 */
export async function getProductExplanationByBarcode(barcode) {
  if (isAnalysisMocked()) {
    return mockFetchProductExplanationByBarcode(barcode)
  }
  const { data } = await apiClient.get(`/products/${encodeURIComponent(barcode)}/explanation`)
  return data
}
