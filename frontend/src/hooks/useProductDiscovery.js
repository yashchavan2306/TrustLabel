import { useQuery } from '@tanstack/react-query'
import { compareProducts, getProductAlternatives, searchProducts } from '@/services/productService'

export function useProductSearch({ query, page = 1, pageSize = 4 }) {
  const trimmed = String(query || '').trim()
  return useQuery({
    queryKey: ['products-search', trimmed, page, pageSize],
    queryFn: () => searchProducts({ q: trimmed, page, pageSize }),
    enabled: trimmed.length > 0,
  })
}

export function useCompareProducts(barcodes) {
  const normalized = Array.isArray(barcodes)
    ? barcodes.map((b) => String(b).trim()).filter(Boolean)
    : []

  return useQuery({
    queryKey: ['products-compare', normalized],
    queryFn: () => compareProducts(normalized),
    enabled: normalized.length >= 2 && normalized.length <= 4,
    retry: (failureCount, err) => {
      const code = err?.error?.code
      if (
        code === 'invalid_barcode' ||
        code === 'product_not_found' ||
        code === 'validation_error'
      ) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useProductAlternatives(barcode) {
  const trimmed = String(barcode || '').trim()
  return useQuery({
    queryKey: ['products-alternatives', trimmed],
    queryFn: () => getProductAlternatives(trimmed),
    enabled: trimmed.length > 0,
    retry: (failureCount, err) => {
      const code = err?.error?.code
      if (code === 'invalid_barcode' || code === 'product_not_found') {
        return false
      }
      return failureCount < 1
    },
  })
}
