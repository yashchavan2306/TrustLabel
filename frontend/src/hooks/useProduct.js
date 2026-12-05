import { useQuery } from '@tanstack/react-query'
import { getProductByBarcode } from '@/services/productService'

/**
 * TanStack Query hook for GET /api/v1/products/{barcode}.
 * Disables retries on deterministic client/not-found errors (404, 422).
 *
 * @param {string | undefined} barcode
 */
export function useProduct(barcode) {
  return useQuery({
    queryKey: ['product', barcode],
    queryFn: () => getProductByBarcode(barcode),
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
