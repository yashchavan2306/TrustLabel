import { useQuery } from '@tanstack/react-query'
import { getProductAnalysisByBarcode } from '@/services/productService'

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
