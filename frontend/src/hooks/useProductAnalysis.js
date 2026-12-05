import { useQuery } from '@tanstack/react-query'
import {
  getProductAnalysisByBarcode,
  getProductExplanationByBarcode,
} from '@/services/productService'

/**
 * TanStack Query hook for GET /api/v1/products/{barcode}/analysis.
 * Disables retries on deterministic client/not-found errors (404, 422).
 *
 * @param {string | undefined} barcode
 */
export function useProductAnalysis(barcode) {
  return useQuery({
    queryKey: ['product-analysis', barcode],
    queryFn: () => getProductAnalysisByBarcode(barcode),
    enabled: Boolean(barcode),
    retry: (failureCount, err) => {
      const code = err?.error?.code
      if (code === 'invalid_barcode' || code === 'product_not_found') {
        return false
      }
      return failureCount < 1
    },
  })
}

/**
 * Optional explanation hook for GET /api/v1/products/{barcode}/explanation.
 * Never retries on failure so the analysis page renders smoothly without it.
 *
 * @param {string | undefined} barcode
 */
export function useProductExplanation(barcode) {
  return useQuery({
    queryKey: ['product-explanation', barcode],
    queryFn: () => getProductExplanationByBarcode(barcode),
    enabled: Boolean(barcode),
    retry: false,
  })
}
