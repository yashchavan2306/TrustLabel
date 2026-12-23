import { useQuery } from '@tanstack/react-query'
import { getAnalysisByBarcode } from '@/services/analysisService'

/**
 * TanStack Query hook for GET /api/v1/products/{barcode}/analysis.
 * Disables retries on deterministic client/not-found errors (404, 422).
 *
 * @param {string | undefined} barcode
 */
export function useAnalysis(barcode) {
  return useQuery({
    queryKey: ['product-analysis', barcode],
    queryFn: () => getAnalysisByBarcode(barcode),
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
