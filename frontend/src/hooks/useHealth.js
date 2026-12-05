import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from '@/services/healthService'

/**
 * Query backend health status without aggressive retries so unreachable state surfaces fast.
 */
export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    retry: false,
    refetchOnWindowFocus: false,
  })
}
