import { useQuery } from '@tanstack/react-query'
import { useAnalysis } from '@/hooks/useAnalysis'
import { getProductExplanationByBarcode } from '@/services/productService'

/**
 * Alias hook delegating to useAnalysis for legacy callers.
 *
 * @param {string | undefined} barcode
 */
export function useProductAnalysis(barcode) {
  return useAnalysis(barcode)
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
